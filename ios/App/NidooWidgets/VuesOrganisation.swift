import AppIntents
import SwiftUI
import WidgetKit

// Les widgets pour s'organiser : les prochaines dates, ce qu'il reste à faire, le sondage du moment, le mur de la famille.

/// Prochaines dates : le compte à rebours, sur l'écran d'accueil comme sur l'écran verrouillé.
struct VueDates: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            Group {
                if let d = etat.dates.first {
                    switch f {
                    case .accessoryInline: Text("\(d.t) · \(Temps.dansTexte(jours(d), court: true))")
                    case .accessoryCircular: cercle(d)
                    case .accessoryRectangular: rectangle(d)
                    case .systemMedium: moyen(etat, d)
                    default: petit(d, lien: false)
                    }
                } else {
                    rien
                }
            }
            .fond(f) { Theme.azur }
            // toucher : la fiche de cet événement dans l'agenda (Elisa, 21 novembre : « ça nous emmène que rien ») ; le
            // petit, le jour même, fait ce que dit son bouton (tout le petit widget est un seul bouton)
            .widgetURL(Partage.lien(cheminPrincipal(etat)))
        } else {
            VueVide(e: e, f: f, titre: "Prochaines dates")
        }
    }

    private func jours(_ d: Etat.Jour) -> Int { max(0, Temps.dans(d.j, depuis: e.date)) }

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

    private func finie(_ d: Etat.Jour) -> Bool {
        guard let h = d.h, d.j == d.f else { return false }
        let p = h.split(separator: ":").compactMap { Int($0) }
        guard p.count == 2, let debut = Calendar.current.date(bySettingHour: p[0], minute: p[1], second: 0, of: e.date) else { return false }
        return e.date.timeIntervalSince(debut) > 3 * 3600
    }

    private func cheminPrincipal(_ etat: Etat) -> String {
        guard let d = etat.dates.first else { return "agenda" }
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
        if let h = d.h { texte += " · " + h.replacingOccurrences(of: ":", with: " h ") }
        return texte
    }

    @ViewBuilder
    private var rien: some View {
        switch f {
        case .accessoryInline: Text("Rien de prévu")
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                Image(systemName: "calendar").font(.system(size: 22, weight: .semibold))
            }
        case .accessoryRectangular:
            VStack(alignment: .leading) {
                Text("Rien de prévu").font(.headline)
                Text("Ajoute une date dans NIDOO").font(.caption)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        default:
            VStack(spacing: 6) {
                Art("picto-agenda").frame(width: 52, height: 52)
                Text("Rien de prévu").font(rond(15)).foregroundStyle(Theme.encre)
                Text("Ajoute une date dans NIDOO").font(rond(11.5, .medium)).foregroundStyle(Theme.brume).multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    /// Le compte à rebours : un grand chiffre, ou « Auj. » le jour même.
    private func compte(_ d: Etat.Jour, taille: CGFloat) -> some View {
        let n = jours(d)
        return VStack(alignment: .trailing, spacing: -3) {
            if n == 0 {
                Text("C’est").font(rond(10.5, .semibold)).foregroundStyle(Theme.brume)
                Text("auj.").font(rond(taille * 0.72)).foregroundStyle(Theme.violetFonce)
            } else {
                Text("\(n)").font(rond(taille)).foregroundStyle(Theme.violetFonce).contentTransition(.numericText())
                Text(n == 1 ? "jour" : "jours").font(rond(10.5, .semibold)).foregroundStyle(Theme.brume)
            }
        }
    }

    /// `lien` : le bouton est un lien à lui (le moyen) ; dans le petit, c'est tout le widget qui le fait.
    private func petit(_ d: Etat.Jour, lien: Bool) -> some View {
        let g = geste(d)
        return VStack(alignment: .leading, spacing: 3) {
            HStack(alignment: .top) {
                Art(Mots.art(date: d.k)).frame(width: g == nil ? 44 : 38, height: g == nil ? 44 : 38)
                Spacer(minLength: 0)
                compte(d, taille: g == nil ? 34 : 30)
            }
            Spacer(minLength: 0)
            Text(d.t).font(rond(15)).foregroundStyle(Theme.encre).lineLimit(g == nil ? 2 : 1).minimumScaleFactor(0.8)
            Text(quand(d)).font(rond(11.5, .semibold)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.8)
            if let g {
                Group {
                    if lien {
                        Link(destination: Partage.lien("agenda/\(d.id)/\(g.chemin)")) { bouton(g) }
                    } else {
                        bouton(g)
                    }
                }
                .padding(.top, 5)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }

    private func moyen(_ etat: Etat, _ d: Etat.Jour) -> some View {
        HStack(spacing: 12) {
            petit(d, lien: true).frame(width: 126)
            VStack(spacing: 6) {
                let suite = Array(etat.dates.dropFirst().prefix(3))
                if suite.isEmpty {
                    Text("Rien d’autre de prévu").font(rond(12, .medium)).foregroundStyle(Theme.brume)
                }
                ForEach(suite) { s in
                    HStack(spacing: 8) {
                        VStack(spacing: -2) {
                            Text(Temps.numero(s.j)).font(rond(15)).foregroundStyle(Theme.violetFonce)
                            Text(Temps.mois(s.j)).font(rond(9, .semibold)).foregroundStyle(Theme.brume)
                        }
                        .frame(width: 30)
                        VStack(alignment: .leading, spacing: 0) {
                            Text(s.t).font(rond(12.5, .semibold)).foregroundStyle(Theme.encre).lineLimit(1)
                            Text(Temps.dansTexte(max(0, Temps.dans(s.j, depuis: e.date)))).font(rond(10.5, .medium)).foregroundStyle(Theme.brume)
                        }
                        Spacer(minLength: 0)
                        // une autre réunion, un autre rendez-vous aujourd'hui : son petit bouton rond
                        if let g = geste(s) {
                            Link(destination: Partage.lien("agenda/\(s.id)/\(g.chemin)")) {
                                Image(systemName: g.icone)
                                    .font(.system(size: 10.5, weight: .bold))
                                    .foregroundStyle(.white)
                                    .frame(width: 24, height: 24)
                                    .background(Circle().fill(Theme.violetFonce))
                            }
                            .accessibilityLabel(g.titre)
                        }
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 4)
                    .background(RoundedRectangle(cornerRadius: 12, style: .continuous).fill(Color.white.opacity(0.85)))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
    }

    /// Le rond de l'écran verrouillé : de quoi il s'agit (l'icône et le nom), et quand (« Demain », « J-5 »).
    private func cercle(_ d: Etat.Jour) -> some View {
        let n = jours(d)
        return ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 0) {
                Image(systemName: Self.icone(d.k)).font(.system(size: 12, weight: .bold))
                Text(n == 0 ? "Auj." : n == 1 ? "Demain" : "J-\(n)")
                    .font(.system(size: n == 1 ? 13 : 17, weight: .bold, design: .rounded))
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                Text(Self.nomCourt(d))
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

    static func icone(_ k: String) -> String {
        switch k {
        case "anniversaire": return "birthday.cake.fill"
        case "rdv": return "mappin.and.ellipse"
        default: return "party.popper.fill"
        }
    }

    private func rectangle(_ d: Etat.Jour) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Label(d.t, systemImage: Self.icone(d.k))
                .font(.system(size: 14, weight: .bold, design: .rounded))
                .lineLimit(1)
            Text(Temps.dansTexte(jours(d))).font(.system(size: 13, weight: .semibold, design: .rounded))
            Text(quand(d)).font(.system(size: 12, weight: .regular, design: .rounded)).opacity(0.75).lineLimit(1)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Une case à cocher ronde ; cochée, la ligne se raye tout de suite (avant même la réponse du serveur).
struct CaseACocher: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 8) {
            Image(systemName: configuration.isOn ? "checkmark.circle.fill" : "circle")
                .font(.system(size: 19, weight: .semibold))
                .foregroundStyle(configuration.isOn ? Theme.vert : Theme.violet.opacity(0.6))
            configuration.label
                .strikethrough(configuration.isOn)
                .opacity(configuration.isOn ? 0.45 : 1)
        }
    }
}

/// À faire : la liste de la maison, à cocher sans ouvrir l'appli.
struct VueAFaire: View {
    let e: Entree
    let f: WidgetFamily

    private var titre: String { e.liste == "courses" ? "Courses" : e.liste == "tout" ? "À faire et à acheter" : "À faire" }

    var body: some View {
        if let etat = e.etat {
            let choses = etat.choses(e.liste)
            // trop de choses (18 tâches, par exemple) : la place qu'il faut, puis « Voir les 15 autres dans NIDOO », en
            // violet (on touche) ; avant, le moyen s'arrêtait sans rien dire (Elisa, 20 déc.)
            let place = f == .systemLarge ? 10 : 4
            let trop = choses.count > place
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 6) {
                    Art(e.liste == "courses" ? "picto-courses" : "picto-missions").frame(width: 20, height: 20)
                    Text(titre).font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1)
                    Spacer(minLength: 0)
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
                }
                .padding(.bottom, Esp.s)
                if choses.isEmpty {
                    VStack(spacing: Esp.xs) {
                        Image(systemName: "checkmark.seal.fill").font(.system(size: 30)).foregroundStyle(Theme.vert)
                        Text("Tout est fait !").font(rond(14)).foregroundStyle(Theme.encre)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    // les lignes se répartissent dans la hauteur (4 à 12 points entre deux), au lieu d'un vide en bas
                    let montrees = Array(choses.prefix(trop ? place - 1 : place))
                    ForEach(Array(montrees.enumerated()), id: \.element.id) { i, c in
                        ligne(etat, c).ecartDessous(i == montrees.count - 1 && !trop)
                    }
                    if trop {
                        VoirPlus(texte: "Voir les \(choses.count - place + 1) autres dans NIDOO",
                                 chemin: e.liste == "courses" ? "courses" : e.liste == "tout" ? "organiser" : "afaire")
                    }
                    Spacer(minLength: 0)
                }
            }
            .bandeau(e)
            .fond(f) { Theme.menthe }
            .widgetURL(Partage.lien(e.liste == "courses" ? "courses" : e.liste == "tout" ? "organiser" : "afaire"))
        } else {
            VueVide(e: e, f: f, titre: "À faire")
        }
    }

    private func ligne(_ etat: Etat, _ c: Etat.Chose) -> some View {
        HStack(spacing: 6) {
            Toggle(isOn: false, intent: CocherTache(id: c.id)) {
                Text(c.t).font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
            }
            .toggleStyle(CaseACocher())
            Spacer(minLength: 0)
            if let p = etat.membre(c.p) {
                Pastille(m: p, taille: 20, humeur: false)
            }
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
            .fond(f) { Theme.lavande }
            .widgetURL(Partage.lien("fil"))
        } else {
            VueVide(e: e, f: f, titre: "Sondage")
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
        // jusqu'à 4 choix tiennent ; au-delà, les 3 premiers et un renvoi vers l'appli ; le grand (20 déc.) : jusqu'à 6,
        // au-delà les 5 premiers et le renvoi (même sur le plus petit iPhone, rien ne dépasse)
        let grand = f == .systemLarge
        let place = grand ? (s.choix.count <= 6 ? s.choix.count : 5) : s.choix.count <= 4 ? s.choix.count : 3
        let serre = !grand && s.choix.count >= 4
        let total = max(1, s.voix.reduce(0, +))
        let montres = Array(s.choix.prefix(place).enumerated())
        let plus = s.choix.count > place
        return VStack(alignment: .leading, spacing: 0) {
            HStack(spacing: 7) {
                Pastille(m: etat.membre(s.de), taille: grand ? 34 : serre ? 20 : 24, humeur: false)
                Text(s.q?.isEmpty == false ? s.q! : "Sondage").font(rond(grand ? 17 : 14)).foregroundStyle(Theme.encre).lineLimit(grand ? 2 : 1).minimumScaleFactor(0.8)
            }
            .padding(.bottom, Esp.s)
            // les choix se répartissent dans la hauteur (avant : serrés en haut, un vide en bas)
            ForEach(montres, id: \.offset) { i, choix in
                barre(s, i, choix, total: total, grand: grand, serre: serre)
                    .ecartDessous(i == montres.count - 1 && !plus, min: serre ? 4 : 5, max: grand ? Esp.m : 10)
            }
            if plus {
                VoirPlus(texte: "Voir les \(s.choix.count - place) autres choix dans NIDOO", chemin: "fil")
            }
            Spacer(minLength: 0)
            if grand {
                let votes = s.voix.reduce(0, +)
                Text(votes == 0 ? "Pas encore de vote : sois le premier" : votes == 1 ? "1 vote" : "\(votes) votes")
                    .font(Txt.lien).foregroundStyle(Theme.brume)
            }
        }
    }

    private func barre(_ s: Etat.Sondage, _ i: Int, _ choix: String, total: Int, grand: Bool, serre: Bool) -> some View {
        let voix = s.voix[sur: i] ?? 0
        let part = CGFloat(voix) / CGFloat(total)
        return Button(intent: Voter(id: s.id, c: i)) {
            ZStack(alignment: .leading) {
                RoundedRectangle(cornerRadius: 11, style: .continuous).fill(Color.white.opacity(0.85))
                GeometryReader { g in
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .fill((s.moi == i ? Theme.violet : Theme.violet.opacity(0.45)).opacity(0.38))
                        .frame(width: max(voix > 0 ? 22 : 0, g.size.width * part))
                }
                HStack(spacing: 5) {
                    if s.moi == i { Image(systemName: "checkmark.circle.fill").font(.system(size: 13)).foregroundStyle(Theme.violetFonce) }
                    Text(choix).font(grand ? rond(14.5, .semibold) : Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
                    Spacer(minLength: 2)
                    Text("\(voix)").font(grand ? rond(14.5) : rond(13)).foregroundStyle(Theme.violetFonce).contentTransition(.numericText()).invalidatableContent()
                }
                .padding(.horizontal, grand ? 12 : 10)
            }
            .frame(height: grand ? 36 : serre ? 23 : 26)
        }
        .buttonStyle(.plain)
    }
}

/// Le mur de la famille : toute la maison d'un coup d'œil.
struct VueMur: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            // peu de monde, peu de cartes : tout grandit un peu et l'espace qui reste se répartit, au lieu d'un grand
            // vide au milieu (Elisa, 21 novembre : « problème d'espace »)
            let liste = Array(cartes(etat).prefix(4))
            // jusqu'à six, comme « Ma famille » (avant, cinq : le sixième manquait)
            let gens = Array(etat.membres.prefix(6))
            let large = liste.count <= 3
            VStack(spacing: 8) {
                HStack(spacing: 10) {
                    Art("maison-\(etat.famille.m)").frame(width: 58, height: 58)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(etat.famille.n).font(rond(19)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.7)
                        HStack(spacing: 4) {
                            Art("picto-etoile").frame(width: 15, height: 15)
                            Text("\(etat.famille.e) étoiles").font(rond(12.5, .semibold)).foregroundStyle(Theme.violetFonce)
                        }
                    }
                    Spacer(minLength: 0)
                }
                Spacer(minLength: 0)
                // une ou deux cartes seulement : la famille prend la place (têtes plus grandes) au lieu de flotter
                // entre deux grands vides (20 déc.)
                let aise = liste.count <= 2
                let tete: CGFloat = gens.count <= 3 ? (aise ? 64 : 54) : gens.count <= 5 ? (aise ? 60 : 46) : (aise ? 50 : 40)
                HStack(alignment: .top, spacing: 2) {
                    ForEach(gens) { m in
                        VStack(spacing: Esp.xs) {
                            Pastille(m: m, taille: tete)
                            Text(m.id == etat.moi ? "Moi" : m.n).font(rond(tete >= 54 ? 12.5 : 10.5, .semibold)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.75)
                        }
                        .frame(maxWidth: gens.count <= 3 ? 96 : .infinity)
                    }
                }
                .frame(maxWidth: .infinity)
                Spacer(minLength: 0)
                VStack(spacing: 8) {
                    ForEach(liste) { c in
                        Link(destination: Partage.lien(c.ou)) {
                            carte(titre: c.titre, sous: c.sous, large: large) { Art(c.art) }
                        }
                    }
                }
            }
            .fond(f) { Theme.lavande }
            .widgetURL(Partage.lien("maison"))
        } else {
            VueVide(e: e, f: f, titre: "Le mur de la famille")
        }
    }

    private struct Carte: Identifiable {
        let id: String
        let art: String
        let titre: String
        let sous: String
        let ou: String
    }

    /// Ce qui compte en ce moment, le plus pressant d'abord.
    private func cartes(_ etat: Etat) -> [Carte] {
        var c: [Carte] = []
        if let r = etat.recues.first, let de = etat.membre(r.de) {
            c.append(Carte(id: "attention", art: "geste-\(r.k)", titre: "\(de.n) \(Mots.dit(r.k))", sous: Temps.ilYA(r.q, depuis: e.date), ou: "recus"))
        }
        if let p = etat.parties.first(where: { !$0.fini && $0.tour == etat.moi }) {
            let nom = etat.membre(p.adversaire(de: etat.moi))?.n ?? "un proche"
            c.append(Carte(id: "jeu", art: p.k == "morpion" ? "jeu-morpion" : "jeu-puissance4", titre: "À toi de jouer", sous: (p.k == "morpion" ? "Morpion" : "Puissance 4") + " contre \(nom)", ou: "maison"))
        }
        if let d = etat.dates.first {
            c.append(Carte(id: "date", art: Mots.art(date: d.k), titre: d.t, sous: Temps.dansTexte(max(0, Temps.dans(d.j, depuis: e.date))) + " · " + Temps.jourCourt(d.j), ou: "organiser"))
        }
        let taches = etat.choses("taches")
        if let premiere = taches.first {
            c.append(Carte(id: "taches", art: "picto-missions", titre: taches.count == 1 ? "1 chose à faire" : "\(taches.count) choses à faire", sous: premiere.t, ou: "organiser"))
        }
        if let s = etat.sondage, s.moi == nil {
            c.append(Carte(id: "sondage", art: "picto-bulle", titre: s.q?.isEmpty == false ? s.q! : "Un sondage t’attend", sous: "Donne ton avis", ou: "fil"))
        }
        let courses = etat.choses("courses")
        if let premiere = courses.first {
            c.append(Carte(id: "courses", art: "picto-courses", titre: courses.count == 1 ? "1 course à faire" : "\(courses.count) courses à faire", sous: premiere.t, ou: "organiser"))
        }
        if c.isEmpty {
            c.append(Carte(id: "calme", art: "picto-etoile", titre: "Tout est calme à la maison", sous: "Envoie une attention à un proche", ou: "maison"))
        }
        return c
    }

    /// Une carte : elle s'étire (jusqu'à une hauteur raisonnable) pour occuper la place quand il y en a peu.
    private func carte<Icone: View>(titre: String, sous: String, large: Bool, @ViewBuilder icone: () -> Icone) -> some View {
        HStack(spacing: large ? 11 : 9) {
            icone().frame(width: large ? 36 : 30, height: large ? 36 : 30)
            VStack(alignment: .leading, spacing: large ? 1 : 0) {
                Text(titre).font(rond(large ? 14.5 : 13, .bold)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.8)
                Text(sous).font(rond(large ? 12 : 11, .medium)).foregroundStyle(Theme.brume).lineLimit(1)
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").font(.system(size: large ? 12 : 11, weight: .bold)).foregroundStyle(Theme.brume.opacity(0.6))
        }
        .padding(.horizontal, large ? 12 : 10)
        .padding(.vertical, 6)
        .frame(maxWidth: .infinity, minHeight: 44, maxHeight: large ? 64 : 52)
        .background(RoundedRectangle(cornerRadius: large ? 18 : 16, style: .continuous).fill(Color.white.opacity(0.88)))
    }
}

// ───────── L'activité en direct : le prochain rendez-vous (écran verrouillé et île dynamique) ─────────

enum Rdv {
    static let nuit = Color(hex: 0x241B4D)
    static let lilas = Color(hex: 0xCFC1FF)

    static func art(_ genre: String) -> String {
        genre == "anniversaire" ? "picto-gateau" : genre == "rdv" ? "picto-lieu" : "picto-fete"
    }

    /// « 14 h 00 »
    static func heure(_ d: Date) -> String {
        let f = DateFormatter()
        f.locale = Temps.fr
        f.dateFormat = "H 'h' mm"
        return f.string(from: d)
    }

    /// « 14 h 00 · Cabinet du Dr Martin »
    static func details(_ s: RendezVous.ContentState) -> String {
        [heure(s.debut), s.lieu].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
    }

    /// L'heure venue : ce que propose l'île (son mot et son icône), à la place de « C'est l'heure ».
    static func apres(_ a: String?) -> (texte: String, icone: String)? {
        switch a ?? "" {
        case "billet": return ("Fichiers", "paperclip")
        case "visio": return ("Rejoindre", "video.fill")
        case "route": return ("Y aller", "location.fill")
        default: return nil
        }
    }

    /// Où mène un toucher : la fiche du rendez-vous ; l'heure venue, le billet, la visio ou l'itinéraire.
    static func lien(id: String, s: RendezVous.ContentState, passe: Bool) -> URL {
        let geste = ["billet": "billet", "visio": "rejoindre", "route": "y-aller"][s.apres ?? ""]
        let venue = passe || s.debut <= Date()
        return Partage.lien(venue && geste != nil ? "agenda/\(id)/\(geste!)" : "agenda/\(id)")
    }
}

/// Le temps qu'il reste : iOS le fait défiler tout seul. L'heure venue : « Fichiers », « Rejoindre », « Y aller »
/// (un toucher y mène), sinon « C'est l'heure ».
/// (Un texte qui compte prend toute la largeur qu'on lui laisse : on lui donne juste celle de ses chiffres.)
struct RdvCompte: View {
    let debut: Date
    var taille: CGFloat = 30
    var passe = false
    var apres: String? = nil

    var body: some View {
        let maintenant = Date()
        if passe || debut <= maintenant {
            if let a = Rdv.apres(apres) {
                HStack(spacing: max(3, taille * 0.18)) {
                    Image(systemName: a.icone).font(.system(size: max(10, taille * 0.5), weight: .bold))
                    Text(a.texte).font(rond(max(11, taille * 0.56))).lineLimit(1)
                }
                .fixedSize()
            } else {
                Text("C’est l’heure").font(rond(max(11, taille * 0.56))).lineLimit(1).fixedSize()
            }
        } else {
            Text(timerInterval: maintenant...debut, countsDown: true)
                .font(.system(size: taille, weight: .bold, design: .rounded))
                .monospacedDigit()
                .multilineTextAlignment(.trailing)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .frame(width: taille * (debut.timeIntervalSince(maintenant) < 3600 ? 3.0 : 3.95), alignment: .trailing)
        }
    }
}

/// Sur l'écran verrouillé : le rendez-vous, où, avec qui, et le compte à rebours.
struct VueRdvVerrou: View {
    let genre: String
    let s: RendezVous.ContentState
    var passe = false

    var body: some View {
        HStack(spacing: 11) {
            Art(Rdv.art(genre))
                .frame(width: 40, height: 40)
                .padding(5)
                .background(RoundedRectangle(cornerRadius: 15, style: .continuous).fill(Color.white.opacity(0.12)))
            VStack(alignment: .leading, spacing: 2) {
                Text(s.titre).font(rond(16)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.85)
                Text(Rdv.details(s)).font(rond(12.5, .medium)).foregroundStyle(Color.white.opacity(0.78)).lineLimit(1)
                if let avec = s.avec, !avec.isEmpty {
                    Text(avec).font(rond(11.5, .semibold)).foregroundStyle(Rdv.lilas).lineLimit(1)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            VStack(alignment: .trailing, spacing: 0) {
                if !passe, s.debut > Date() {
                    Text("dans").font(rond(10.5, .semibold)).foregroundStyle(Color.white.opacity(0.6))
                }
                RdvCompte(debut: s.debut, taille: 24, passe: passe, apres: s.apres).foregroundStyle(Rdv.lilas)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 13)
    }
}

/// L'île dynamique, ouverte (appui long) : l'illustration, le titre, le compte, puis où et avec qui.
struct IleRdvIllustration: View {
    let genre: String
    var taille: CGFloat = 40
    var body: some View { Art(Rdv.art(genre)).frame(width: taille, height: taille) }
}

struct IleRdvBas: View {
    let s: RendezVous.ContentState
    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: "clock.fill").font(.system(size: 11, weight: .bold)).foregroundStyle(Rdv.lilas)
            Text(Rdv.details(s)).font(rond(13, .medium)).foregroundStyle(Color.white.opacity(0.85)).lineLimit(1)
            Spacer(minLength: 4)
            if let avec = s.avec, !avec.isEmpty {
                Text(avec).font(rond(12, .semibold)).foregroundStyle(Rdv.lilas).lineLimit(1)
            }
        }
    }
}

// ───────── « Notre série » : sur l'écran verrouillé ─────────

/// « Notre série » (Elisa, 20 déc. : des petits widgets pour l'écran verrouillé) : les jours de suite, et les étoiles de
/// la maison. L'écran verrouillé dessine en blanc translucide : des symboles et des chiffres, pas d'illustrations.
struct VueSerie: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            let s = serie(etat)
            Group {
                switch f {
                case .accessoryInline:
                    Label("\(s.n) jour\(s.n > 1 ? "s" : "") · \(etat.famille.e) étoiles", systemImage: s.ajd ? "flame.fill" : "flame")
                case .accessoryCircular:
                    ZStack {
                        AccessoryWidgetBackground()
                        VStack(spacing: -1) {
                            Image(systemName: s.ajd ? "flame.fill" : "flame").font(.system(size: 14, weight: .bold))
                            Text("\(s.n)").font(.system(size: 22, weight: .heavy, design: .rounded)).minimumScaleFactor(0.6).contentTransition(.numericText())
                        }
                    }
                    .accessibilityLabel("\(s.n) jours de suite")
                default:
                    VStack(alignment: .leading, spacing: 1) {
                        Label(s.n > 0 ? "\(s.n) jour\(s.n > 1 ? "s" : "") de suite" : "Pas encore de série", systemImage: s.ajd ? "flame.fill" : "flame")
                            .font(.headline)
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                        Label("\(etat.famille.e) étoiles", systemImage: "star.fill").font(.caption.weight(.semibold)).lineLimit(1)
                        Text(s.ajd ? "Aujourd’hui, c’est fait" : s.n > 0 ? "Passe aujourd’hui pour la garder" : "Passe à la maison pour commencer")
                            .font(.caption)
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            .fond(f) { Theme.lavande }
            .widgetURL(Partage.lien("maison"))
        } else {
            VueVide(e: e, f: f, titre: "Notre série")
        }
    }

    /// La série telle qu'elle est le jour affiché : un état d'hier n'a pas encore compté aujourd'hui ; et si hier n'avait
    /// pas compté non plus, la série est retombée.
    private func serie(_ etat: Etat) -> Etat.Serie {
        let s = etat.serie ?? Etat.Serie(n: 0, ajd: false)
        let c = Calendar.current.dateComponents([.year, .month, .day], from: e.date)
        let auj = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
        if etat.jour == auj { return s }
        return Etat.Serie(n: s.ajd ? s.n : 0, ajd: false)
    }
}

/// Repas de la semaine (Elisa, 20 déc. : « un widget aussi courses / semaine des menus ») : la bande des sept jours,
/// les prochains repas prévus et, en grand, toute la semaine et les courses à cocher. Toucher : l'onglet Repas.
struct VueRepas: View {
    let e: Entree
    let f: WidgetFamily

    private var grand: Bool { f == .systemLarge }

    var body: some View {
        if let etat = e.etat {
            let plats = aVenir(etat)
            VStack(alignment: .leading, spacing: Esp.s) {
                entete(etat)
                bande(plats)
                if plats.isEmpty {
                    rien
                } else if grand {
                    // la semaine et les courses prennent ce qu'il y a de place : une semaine pleine (midi et soir
                    // chaque jour) raccourcit d'abord les courses, puis le nombre de jours — rien ne sort du cadre
                    ViewThatFits(in: .vertical) {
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
            .widgetURL(Partage.lien("repas"))
        } else {
            VueVide(e: e, f: f, titre: "Repas de la semaine")
        }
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
        let cal = Calendar.current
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
        f.dateFormat = "EEE"
        return "\(f.string(from: d).capitalized) \(quand)"
    }

    private func nom(_ p: Etat.Plat) -> String { p.t ?? "Un plat" }

    // ───────── Les morceaux ─────────

    private func entete(_ etat: Etat) -> some View {
        let n = etat.choses("courses").count
        return HStack(spacing: 6) {
            Art("picto-repas").frame(width: 22, height: 22)
            Text("Repas de la semaine").font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.8)
            Spacer(minLength: 2)
            if n > 0 && !grand {
                Link(destination: Partage.lien("courses")) {
                    HStack(spacing: 3) {
                        Art("picto-courses").frame(width: 15, height: 15)
                        Text("\(n)").font(rond(12)).foregroundStyle(Theme.encre)
                    }
                    .padding(.horizontal, 7)
                    .padding(.vertical, 2.5)
                    .background(Capsule().fill(Color.white.opacity(0.85)))
                }
            }
        }
    }

    /// La bande des sept jours (comme dans l'onglet Repas) : aujourd'hui en violet, un point sous les jours prévus.
    private func bande(_ plats: [Etat.Plat]) -> some View {
        let prevus = Set(plats.map(\.j))
        let lettre = DateFormatter()
        lettre.locale = Temps.fr
        lettre.dateFormat = "EEEEE"
        return HStack(spacing: 4) {
            ForEach(Array(jours.enumerated()), id: \.offset) { i, d in
                let auj = i == 0
                VStack(spacing: 0) {
                    Text(lettre.string(from: d).uppercased()).font(rond(9.5, .semibold))
                        .foregroundStyle(auj ? Color.white.opacity(0.85) : Theme.brume)
                    Text("\(Calendar.current.component(.day, from: d))").font(rond(grand ? 14 : 13))
                        .foregroundStyle(auj ? Color.white : Theme.encre)
                    Circle()
                        .fill(prevus.contains(cleDe(d)) ? (auj ? Color.white : Theme.violet) : Color.clear)
                        .frame(width: 4, height: 4)
                        .padding(.top, 1)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 3)
                .background(RoundedRectangle(cornerRadius: 10, style: .continuous).fill(auj ? Theme.violet : Color.white.opacity(0.7)))
            }
        }
    }

    /// Le moyen : les n prochains repas prévus, dans une carte qui prend toute la hauteur libre.
    private func prochains(_ plats: [Etat.Plat], _ n: Int) -> some View {
        let maintenant = Calendar.current.component(.hour, from: e.date)
        let auj = cleDe(e.date)
        // ce midi est passé à partir de 14 h
        let restants = plats.filter { !($0.j == auj && $0.r == "midi" && maintenant >= 14) }
        var groupes: [(j: String, r: String, plats: [Etat.Plat])] = []
        for p in restants {
            if let i = groupes.firstIndex(where: { $0.j == p.j && $0.r == p.r }) { groupes[i].plats.append(p) } else { groupes.append((p.j, p.r, [p])) }
        }
        let montres = Array(groupes.prefix(n).enumerated())
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(montres, id: \.offset) { i, g in
                ligne(moment(g.j, g.r), g.plats).ecartDessous(i == montres.count - 1, min: Esp.xs, max: Esp.s)
            }
        }
        .padding(.horizontal, Esp.m)
        .padding(.vertical, Esp.s)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.white.opacity(0.85)))
    }

    private func ligne(_ quand: String, _ plats: [Etat.Plat]) -> some View {
        HStack(spacing: 6) {
            Text(quand).font(Txt.detail).foregroundStyle(Theme.brume).lineLimit(1).frame(width: 82, alignment: .leading)
            if let emoji = plats.first?.e, !emoji.isEmpty { Text(emoji).font(.system(size: 14)) }
            Text(plats.map(nom).joined(separator: " · ")).font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
            Spacer(minLength: 0)
        }
    }

    private func dessous(_ etat: Etat, _ plats: [Etat.Plat], jours n: Int, courses k: Int) -> some View {
        VStack(alignment: .leading, spacing: Esp.s) {
            semaine(plats, n)
            Spacer(minLength: 0)
            courses(etat, k)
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
                                    Text(ps.map { [$0.e, nom($0)].compactMap { $0 }.joined(separator: " ") }.joined(separator: " · "))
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
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.white.opacity(0.85)))
    }

    /// « Auj. », « Demain », « Mer. 23 »
    private func etiquette(_ j: String) -> String {
        let n = Temps.dans(j, depuis: e.date)
        if n <= 0 { return "Auj." }
        if n == 1 { return "Demain" }
        guard let d = Temps.jour(j) else { return j }
        let f = DateFormatter()
        f.locale = Temps.fr
        f.dateFormat = "EEE d"
        return f.string(from: d).capitalized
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
                    Toggle(isOn: false, intent: CocherTache(id: c.id)) {
                        Text(c.t).font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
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
