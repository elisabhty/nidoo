import SwiftUI
import WidgetKit

// « Ses deux maisons » (Elisa, 25 déc. : « pareil, tester la garde alternée pour construire les widgets qui vont parfaitement »).
// Ce que des parents d'essai cherchaient en ouvrant l'appli : chez qui il dort ce soir, le jour où il change de maison, et ce
// jour-là, l'heure et l'endroit. En petit : sa maison de ce soir, et lui devant. En moyen : aussi sa semaine, comme sur son
// calendrier. Des jours, jamais un compte à rebours en heures ni en nuits (Elisa : « stressant »).
// Pas d'île dynamique ni d'écran verrouillé, exprès : ce planning est privé, il ne se montre pas à qui passe.
// Les règles : Partage/DeuxRegles.swift ; ce qu'on garde : Partage/DeuxDirect.swift.

// ───────── Ce qu'on montre, jour après jour ─────────

struct EntreeDeux: EntreeChez {
    var date: Date
    var chez = Chez()
    var etat: DeuxEtat?
    var branche = true
    var rebrancher = false
}

struct FournisseurDeux: TimelineProvider {
    func placeholder(in context: Context) -> EntreeDeux { .exemple.enAttente() }

    func getSnapshot(in context: Context, completion: @escaping (EntreeDeux) -> Void) {
        if context.isPreview { return completion(.exemple) }
        Task { completion(await Self.lire()) }
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<EntreeDeux>) -> Void) {
        Task { completion(Self.suite(await Self.lire())) }
    }

    private static func lire() async -> EntreeDeux {
        guard Partage.branche else { return EntreeDeux(date: Date(), branche: false) }
        if let refusee = Partage.reglages.string(forKey: "cle_refusee"), refusee == Partage.cle {
            return EntreeDeux(date: Date(), branche: false, rebrancher: true)
        }
        let etat = DeuxMemoire.age > 15 ? await DeuxMemoire.actualiser() : DeuxMemoire.etat
        Memoire.connaitre((etat?.enfants ?? []).flatMap { [$0.n, $0.autre] })
        return EntreeDeux(date: Date(), etat: etat)
    }

    /// Le widget change tout seul, une semaine durant, même sans réseau : à minuit (« demain » devient « aujourd'hui »), à cinq
    /// heures (la nuit d'hier est finie), et à l'heure de chaque relais.
    static func suite(_ base: EntreeDeux) -> Timeline<EntreeDeux> {
        let ici = base.date, cal = Calendar.current
        var instants: Set<Date> = []
        let gardes = (base.etat?.enfants ?? []).compactMap { Deux.Garde($0) }
        if !gardes.isEmpty {
            let matin = cal.startOfDay(for: ici)
            for k in 0...7 {
                guard let jour = cal.date(byAdding: .day, value: k, to: matin) else { continue }
                instants.insert(jour.addingTimeInterval(1))
                if let cinq = cal.date(bySettingHour: 5, minute: 0, second: 1, of: jour) { instants.insert(cinq) }
                for g in gardes {
                    guard let p = g.passage(Deux.jour(jour, cal)) else { continue }
                    let h = p.heure.split(separator: ":").compactMap { Int($0) }
                    if h.count == 2, let relais = cal.date(bySettingHour: h[0], minute: h[1], second: 1, of: jour) { instants.insert(relais) }
                }
            }
        }
        var entrees = [base]
        for d in instants.sorted() where d > ici {
            var e = base
            e.date = d
            entrees.append(e)
        }
        // (une demande de l'autre parent, un changement accepté : l'appli le dit tout de suite ; sinon, on relit)
        return Timeline(entries: entrees, policy: .after(ici.addingTimeInterval(2 * 3600)))
    }
}

/// Un enfant, ou des frères et sœurs qui vont ensemble : une seule ligne pour eux.
struct GroupeDeux: Identifiable {
    let enfants: [DeuxEtat.Enfant]
    let g: Deux.Garde?
    let m: Deux.Moment?
    /// aujourd'hui
    let auj: Int

    var x: DeuxEtat.Enfant { enfants[0] }
    var id: String { x.id }
    var moi: Character { x.cote == "a" ? "a" : "b" }
    var noms: String { Deux.ensemble(enfants.map { Nuits.prenomBebe($0.n) }) }
    var plusieurs: Bool { enfants.count > 1 }
    /// il est chez moi en ce moment
    var chezMoi: Bool { m?.ici == moi }
    /// le relais d'aujourd'hui, encore à venir
    var relaisDuJour: Deux.Passage? { m?.prochain.flatMap { $0.jour == auj ? $0 : nil } }

    static func de(_ e: DeuxEtat, _ date: Date, _ cal: Calendar = .current) -> [GroupeDeux] {
        let auj = Deux.jour(date, cal)
        var cles: [String] = [], l: [String: [DeuxEtat.Enfant]] = [:]
        for x in e.enfants {
            var cle = "\(x.lien) \(x.autre) \(x.ouvert) \(x.relie) \(x.expire) \(x.demandes)"
            if let g = Deux.Garde(x) {
                cle += String((-1..<21).map { g.nuit(auj + $0) })
                if let p = g.moment(date, cal).prochain { cle += Deux.ouQuand(p, g, moi: "a", autre: "b") }
            } else {
                cle += " sans"
            }
            if l[cle] == nil { cles.append(cle) }
            l[cle, default: []].append(x)
        }
        return cles.compactMap { l[$0] }.map { t in
            let g = Deux.Garde(t[0])
            return GroupeDeux(enfants: t, g: g, m: g?.moment(date, cal), auj: auj)
        }
    }

    /// Ce qui m'attend (les mêmes mots que sur l'accueil) ; rien : nil.
    var attente: String? {
        if x.ouvert { return "Quelqu’un a ouvert ton lien" }
        let l = x.demandes.filter { !$0.mien }
        guard let d = l.first else { return nil }
        if l.count > 1 { return "\(x.autre) attend ta réponse" }
        if d.genre == "rythme" { return "\(x.autre) propose un \(g == nil ? "" : "autre ")planning" }
        return "\(x.autre) propose \(d.rend == nil ? "un changement" : "deux changements")"
    }

    /// Les nuits de sa demande, entourées sur la semaine.
    var voulues: Set<Int> {
        Set(x.demandes.filter { !$0.mien && $0.genre == "echange" }.flatMap { [$0.prend, $0.rend] }.compactMap { $0.flatMap { Deux.num($0) } })
    }

    /// Le titre et la suite, en petit (sa tête dit déjà qui) ou en moyen.
    func dire(court: Bool) -> (titre: String, suite: String, lieu: String) {
        let autre = x.autre
        guard let g, let m else {
            if !x.relie, attente == nil {
                return x.expire ? ("Ton invitation a expiré", "Touche pour en envoyer une nouvelle", "") : ("Ton invitation attend \(autre)", "Pour partager le planning \(Nuits.de(noms))", "")
            }
            if x.demandes.contains(where: { $0.mien && $0.genre == "rythme" }) { return ("Proposition envoyée", "En attente de la réponse \(Nuits.de(autre))", "") }
            return ("Le planning \(Nuits.de(noms))", "Il reste à le choisir avec \(autre)", "")
        }
        if let p = relaisDuJour {
            let arrive = p.vers == moi, lieu = Deux.direLieu(p, g, moi: moi, autre: autre)
            let quoi = arrive ? "\(noms) \(plusieurs ? "arrivent" : "arrive")" : "\(noms) \(plusieurs ? "rejoignent" : "rejoint") \(autre)"
            if court { return (quoi, "Aujourd’hui à\u{00A0}\(Deux.direHeure(p.heure))", lieu == "chez \(autre)" && !arrive ? "" : lieu) }
            return ("\(quoi)\(arrive ? " chez toi" : "") aujourd’hui", ouQuand("À ", p, g), "")
        }
        let ou = chezMoi ? "chez\u{00A0}toi" : "chez\u{00A0}\(autre)"
        let titre = court ? "\(ou.prefix(1).uppercased())\(ou.dropFirst()) ce soir" : "\(noms) \(plusieurs ? "dorment" : "dort") \(ou) ce soir"
        guard let p = m.prochain else { return (titre, "Aucun relais prévu", "") }
        let quand = Deux.quand(p.jour, auj), mot = chezMoi ? "Départ" : "De retour"
        if court {
            if p.jour == auj + 1 { return (titre, "\(chezMoi ? "Départ" : "Retour") \(quand) à\u{00A0}\(Deux.direHeure(p.heure))", Deux.direLieu(p, g, moi: moi, autre: autre)) }
            if chezMoi { return (titre, quand.hasPrefix("le ") ? "Jusqu’au \(quand.dropFirst(3))" : "Jusqu’à \(quand)", "") }
            return (titre, "\(mot) \(quand)", "")
        }
        return (titre, ouQuand("\(mot) \(quand) à\u{00A0}", p, g), "")
    }

    /// « Départ vendredi à 16 h 30, à l'école ». Un lieu écrit par un parent (« devant la gare ») reste dans ses mots.
    private func ouQuand(_ debut: String, _ p: Deux.Passage, _ g: Deux.Garde) -> String {
        let dit = debut + Deux.ouQuand(p, g, moi: moi, autre: x.autre)
        guard !Langue.francais, g.ou == "autre", !p.ecole else { return dit }
        let lieu = Deux.direLieu(p, g, moi: moi, autre: x.autre)
        return Langue.tr(debut + Deux.direHeure(p.heure)) + (lieu.isEmpty ? "" : ", \(lieu)")
    }
}

// ───────── Les couleurs et les pièces ─────────

/// Chez moi en lilas, chez l'autre en vert, comme sur le calendrier : un contour fin sur un fond presque blanc, un peu glacé.
enum CouleurDeux {
    static func fond(_ chezMoi: Bool) -> Color { Color(hex: chezMoi ? 0xF3EEFF : 0xEBF9F1) }
    static func trait(_ chezMoi: Bool) -> Color { Color(hex: chezMoi ? 0xB7A0EE : 0x8CCBA8) }
    static let auj = Color(hex: 0x4B2EA3)
    static let ambre = Color(hex: 0xE2A93B)
    static let ambreFond = Color(hex: 0xFFF3DB)
    static let ambreEncre = Color(hex: 0x6B4A0E)
}

/// Ma maison comme sur l'accueil ; l'autre a un toit vert, et jamais la même forme que la mienne (src/components/deuxMaisons.tsx).
struct MaisonsDeux {
    let mienne: String
    let autre: String

    init(_ type: String?) {
        let t = ["maison", "appartement", "chalet"].contains(type ?? "") ? type! : "maison"
        mienne = "maison-\(t)"
        autre = t == "maison" ? "autre-appartement" : "autre-maison"
    }

    func de(_ chezMoi: Bool) -> String { chezMoi ? mienne : autre }
}

extension DeuxEtat.Enfant {
    var membre: Etat.Membre { Etat.Membre(id: id, n: n, a: a ?? "", c: c, h: nil, tel: false) }
}

/// Une maison posée sur sa ligne (elles n'ont pas toutes la même hauteur).
private struct MaisonDeux: View {
    let nom: String
    let large: CGFloat
    let haut: CGFloat
    var body: some View { Art(nom).frame(width: large, height: haut, alignment: .bottom) }
}

/// Les têtes de ceux qui vont ensemble, l'une sur l'autre.
struct TetesDeux: View {
    let enfants: [DeuxEtat.Enfant]
    let taille: CGFloat
    var ecart: CGFloat = 0.56
    var bord: Color = .white
    /// quelque chose attend ma réponse
    var point = false

    var body: some View {
        let l = Array(enfants.prefix(3))
        ZStack(alignment: .leading) {
            ForEach(Array(l.enumerated()), id: \.offset) { i, x in
                TeteNuit(m: x.membre, taille: taille, bord: bord, epais: taille * 0.05)
                    .shadow(color: Color(hex: 0x3C2878, opacite: 0.22), radius: taille * 0.07, y: taille * 0.05)
                    .offset(x: CGFloat(i) * taille * ecart)
            }
        }
        .frame(width: taille * (1 + CGFloat(l.count - 1) * ecart), height: taille, alignment: .leading)
        .overlay(alignment: .topTrailing) {
            if point { Circle().fill(Theme.rouge).frame(width: taille * 0.28, height: taille * 0.28).background(Circle().fill(.white).padding(-taille * 0.045)) }
        }
    }
}

/// Sa maison de ce soir, et lui devant.
struct SoirDeux: View {
    let enfants: [DeuxEtat.Enfant]
    let maison: String
    /// 1 : 130 de large, 92 de haut
    let k: CGFloat

    var body: some View {
        let seul = enfants.count == 1
        ZStack(alignment: .bottom) {
            MaisonDeux(nom: maison, large: 98 * k, haut: 92 * k).frame(maxWidth: .infinity, alignment: .leading).padding(.leading, (seul ? 5 : 0) * k)
            TetesDeux(enfants: enfants, taille: (enfants.count > 2 ? 44 : 52) * k).frame(maxWidth: .infinity, alignment: .trailing)
        }
        .frame(width: (seul ? 128 : 138) * k, height: 92 * k)
    }
}

/// D'une maison à l'autre, et lui sur le chemin.
struct RelaisDeux: View {
    let enfants: [DeuxEtat.Enfant]
    let de: String
    let vers: String
    /// 1 : 146 de large, 78 de haut
    let k: CGFloat
    @Environment(\.widgetRenderingMode) private var rendu

    var body: some View {
        ZStack(alignment: .top) {
            HStack(alignment: .bottom) {
                MaisonDeux(nom: de, large: 58 * k, haut: 54 * k)
                Spacer(minLength: 0)
                MaisonDeux(nom: vers, large: 58 * k, haut: 54 * k)
            }
            Path { p in
                p.move(to: CGPoint(x: 27 * k, y: 59 * k))
                p.addCurve(to: CGPoint(x: 119 * k, y: 59 * k), control1: CGPoint(x: 42 * k, y: 80 * k), control2: CGPoint(x: 104 * k, y: 80 * k))
            }
            .stroke(rendu == .accented ? Color.white : CouleurDeux.trait(true), style: StrokeStyle(lineWidth: 3.4 * k, lineCap: .round, dash: [0.1, 8 * k]))
            if !enfants.isEmpty {
                TetesDeux(enfants: enfants, taille: (enfants.count > 2 ? 38 : 48) * k, ecart: 0.5).frame(height: 78 * k, alignment: .bottom)
            }
        }
        .frame(width: 146 * k, height: 78 * k)
    }
}

/// « Papa propose un changement », en ambre, comme sur l'accueil : un contour, pas un aplat.
struct AttenteDeux: View {
    let texte: String
    let taille: CGFloat

    var body: some View {
        Text(texte).font(rond(taille)).foregroundStyle(CouleurDeux.ambreEncre)
            .lineLimit(2).minimumScaleFactor(0.8).multilineTextAlignment(.center)
            .padding(.horizontal, taille * 0.95).padding(.vertical, taille * 0.46)
            .socle(RoundedRectangle(cornerRadius: taille * 1.35, style: .continuous), CouleurDeux.ambreFond)
            .overlay(RoundedRectangle(cornerRadius: taille * 1.35, style: .continuous).strokeBorder(CouleurDeux.ambre.opacity(0.75), lineWidth: 1.2))
    }
}

/// Sa semaine à partir d'aujourd'hui, comme sur son calendrier : un ruban par maison, le jour du relais en blanc.
struct SemaineDeux: View {
    let g: Deux.Garde
    let moi: Character
    let auj: Int
    var voulues: Set<Int> = []
    var haut: CGFloat = 38
    var taille: CGFloat = 15

    private struct Ruban: Identifiable {
        let id: Int
        let chezMoi: Bool
        let de: CGFloat
        let a: CGFloat
    }

    private var rubans: [Ruban] {
        var l: [Ruban] = [], depuis: CGFloat = 0, chez = g.nuit(auj - 1)
        for i in 0..<7 {
            let n = g.nuit(auj + i)
            if n == chez { continue }
            // le jour du relais : le matin là où il était, le soir là où il va
            l.append(Ruban(id: i, chezMoi: chez == moi, de: depuis, a: CGFloat(i) + 0.5))
            depuis = CGFloat(i) + 0.5
            chez = n
        }
        l.append(Ruban(id: 7, chezMoi: chez == moi, de: depuis, a: 7))
        return l
    }

    var body: some View {
        GeometryReader { c in
            let w = c.size.width / 7
            ZStack(alignment: .topLeading) {
                ForEach(rubans) { r in
                    let forme = RoundedRectangle(cornerRadius: haut * 0.38, style: .continuous)
                    Color.clear
                        .frame(width: max(0, (r.a - r.de) * w), height: haut)
                        .socle(forme, CouleurDeux.fond(r.chezMoi))
                        .overlay(forme.strokeBorder(CouleurDeux.trait(r.chezMoi), lineWidth: 1.3))
                        .offset(x: r.de * w)
                }
                HStack(spacing: 0) {
                    ForEach(0..<7, id: \.self) { i in jour(i).frame(width: w, height: haut) }
                }
            }
        }
        .frame(height: haut)
    }

    private func jour(_ i: Int) -> some View {
        let j = auj + i
        let relais = g.nuit(j - 1) != g.nuit(j), voulu = voulues.contains(j)
        let d = min(haut * 0.8, 33)
        return Text("\(Deux.date(j).j)")
            .font(rond(taille, i == 0 ? .heavy : .bold))
            .foregroundStyle(i == 0 ? CouleurDeux.auj : voulu ? CouleurDeux.ambreEncre : Theme.encre)
            .frame(width: d, height: d)
            .overlay(alignment: .bottom) {
                // Une flèche le jour du relais, même lorsque les deux couleurs se confondent.
                if relais {
                    Image(systemName: "arrow.left.arrow.right")
                        .font(.system(size: 8, weight: .heavy))
                        .foregroundStyle(CouleurDeux.auj)
                        .padding(.horizontal, 3).padding(.vertical, 1)
                        .background(Capsule().fill(.white))
                        .offset(y: 3)
                        .accessibilityHidden(true)
                }
            }
            .background {
                if i == 0 || relais || voulu {
                    Circle().fill(voulu ? CouleurDeux.ambreFond : .white)
                        .shadow(color: Color(hex: 0x3C2878, opacite: 0.2), radius: 2.5, y: 1)
                        .overlay(Circle().strokeBorder(voulu ? CouleurDeux.ambre : i == 0 ? CouleurDeux.auj : .clear, lineWidth: 2.2))
                }
            }
    }
}

/// « Auj. M J V S D L »
struct JoursDeux: View {
    let auj: Int
    let taille: CGFloat
    var encre: Color
    var brume: Color

    var body: some View {
        HStack(spacing: 0) {
            ForEach(0..<7, id: \.self) { i in
                Text(verbatim: i == 0 ? Langue.tr("Auj.") : Langue.initiale(Deux.jourSemaine(auj + i)) ?? Deux.lettres[Deux.jourSemaine(auj + i)])
                    .font(rond(taille, i == 0 ? .heavy : .semibold))
                    .foregroundStyle(i == 0 ? encre : brume)
                    .lineLimit(1).fixedSize()
                    .frame(maxWidth: .infinity)
            }
        }
        .accessibilityHidden(true)
    }
}

// ───────── Le widget ─────────

struct DeuxWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooDeux", intent: ChoixMaison.self, provider: ParMaison(FournisseurDeux())) { e in
            Selon(e.chez) { f in VueDeux(e: e, f: f) }
        }
        .configurationDisplayName("Ses deux maisons")
        .description("Où ton enfant dort ce soir, et le jour où il change de maison. En moyen, toute sa semaine.")
        .supportedFamilies([.systemSmall, .systemMedium])
        .contentMarginsDisabled()
    }
}

struct VueDeux: View {
    let e: EntreeDeux
    let f: WidgetFamily
    /// En veille sur la table de nuit (StandBy), iOS enlève le fond : les textes sombres y seraient noirs sur noir.
    @Environment(\.showsWidgetContainerBackground) private var fondVisible

    private var petit: Bool { f == .systemSmall }
    private var encre: Color { fondVisible ? Theme.encre : .white }
    private var brume: Color { fondVisible ? Theme.brume : CouleurNuit.doux }

    var body: some View {
        if let etat = e.etat, e.branche {
            let l = GroupeDeux.de(etat, e.date), m = MaisonsDeux(etat.maison)
            if l.isEmpty {
                cadre("maison") { u in invite(m, u) }
            } else {
                cadre("deux/\(l[0].id)") { u in
                    Group {
                        if l.count > 1 {
                            if petit { lignes(Array(l.prefix(3)), m, u) } else { grille(Array(l.prefix(3)), m, u) }
                        } else if petit {
                            seul(l[0], m, u)
                        } else {
                            large(l[0], m, u)
                        }
                    }
                    // (l'iPhone réglé pour cacher ses widgets une fois verrouillé : rien de ce planning ne s'y lit)
                    .privacySensitive()
                }
            }
        } else {
            VueVide(e: Entree(date: e.date, etat: nil, branche: e.branche, rebrancher: e.rebrancher), f: f, titre: "Ses deux maisons")
        }
    }

    /// Le widget d'un bord à l'autre ; `u` : sa taille, 1 sur un grand iPhone, 0,87 sur un petit.
    private func cadre<C: View>(_ lien: String, @ViewBuilder _ contenu: @escaping (CGFloat) -> C) -> some View {
        GeometryReader { g in
            contenu(min(1.06, g.size.height / 170)).frame(width: g.size.width, height: g.size.height)
        }
        .fondPlein(f) { Theme.lavande }
        .ouvre(lien)
    }

    @ViewBuilder private func scene(_ x: GroupeDeux, _ m: MaisonsDeux, _ k: CGFloat, relais: CGFloat) -> some View {
        if let p = x.relaisDuJour {
            RelaisDeux(enfants: x.enfants, de: m.de(p.de == x.moi), vers: m.de(p.vers == x.moi), k: relais)
        } else if x.g != nil {
            SoirDeux(enfants: x.enfants, maison: m.de(x.chezMoi), k: k)
        } else {
            RelaisDeux(enfants: x.enfants, de: m.mienne, vers: m.autre, k: relais)
        }
    }

    /// Le titre, et le cadenas quand je suis le seul à le voir dans ma maison (le même signe partout dans Nidoo).
    private func titre(_ t: String, _ x: GroupeDeux, _ taille: CGFloat) -> some View {
        func ecrit(_ n: CGFloat) -> Text {
            let mots = Text(t).font(rond(n, .heavy)).foregroundColor(encre)
            guard x.x.prive else { return mots }
            return mots + Text("\u{00A0}").font(rond(n, .heavy)) + Text(Image(systemName: "lock.fill")).font(.system(size: n * 0.66, weight: .bold)).foregroundColor(brume)
        }
        // (un rien plus petit s'il le faut, pour que le cadenas ne tombe pas tout seul à la ligne)
        return ViewThatFits(in: .horizontal) {
            ForEach([1, 0.95, 0.9, 0.86], id: \.self) { (k: CGFloat) in ecrit(taille * k).lineLimit(1).fixedSize() }
            ecrit(taille).lineLimit(2).minimumScaleFactor(0.75)
        }
    }

    // ── Petit ──

    private func seul(_ x: GroupeDeux, _ m: MaisonsDeux, _ u: CGFloat) -> some View {
        let d = x.dire(court: true)
        // (un titre sur deux lignes, ou une demande : la maison laisse la place)
        let serre = x.attente != nil || x.g == nil
        return VStack(spacing: 0) {
            scene(x, m, (serre ? 0.8 : d.lieu.isEmpty ? 1 : 0.9) * u, relais: (serre ? 0.84 : x.plusieurs ? 0.88 : 1) * u)
            titre(d.titre, x, 16 * u).padding(.top, (serre ? 6 : 8) * u)
            if let a = x.attente {
                AttenteDeux(texte: a, taille: 12 * u).padding(.top, 6 * u)
            } else {
                Text(d.lieu.isEmpty ? d.suite : "\(d.suite)\n\(d.lieu)").font(rond(12.5 * u, .semibold)).foregroundStyle(brume)
                    .lineLimit(2).minimumScaleFactor(0.8).padding(.top, 1.5 * u)
            }
        }
        .multilineTextAlignment(.center)
        .padding(.horizontal, 11 * u)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(lu(x))
    }

    /// Deux enfants qui n'ont pas le même planning : chacun sa ligne.
    private func lignes(_ l: [GroupeDeux], _ m: MaisonsDeux, _ u: CGFloat) -> some View {
        let trois = l.count > 2
        let tete = (trois ? 38 : 50) * u
        return VStack(alignment: .leading, spacing: (trois ? 9 : 14) * u) {
            ForEach(l) { x in
                Vers("deux/\(x.id)") {
                    HStack(spacing: (trois ? 9 : 12) * u) {
                    tetes(x, m, tete)
                    VStack(alignment: .leading, spacing: 0) {
                        let d = ligne(x)
                        Text(d.titre).font(rond((trois ? 13 : 14.5) * u, .heavy)).foregroundStyle(encre)
                        Text(d.suite).font(rond((trois ? 11 : 11.5) * u, .semibold)).foregroundStyle(brume)
                    }
                    .lineLimit(1).minimumScaleFactor(0.68)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    }
                    .padding(.horizontal, 4 * u)
                    .background(RoundedRectangle(cornerRadius: 13 * u, style: .continuous).fill(.white.opacity(fondVisible ? 0.65 : 0.12)))
                    .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(lu(x))
            }
        }
        .padding(.horizontal, 9 * u)
    }

    private func ligne(_ x: GroupeDeux) -> (titre: String, suite: String) {
        guard x.g != nil, let m = x.m else { return (x.noms, "planning à choisir") }
        if let p = x.relaisDuJour { return (p.vers == x.moi ? "\(x.plusieurs ? "Arrivent" : "Arrive")" : "Vers \(x.x.autre)", "à \(Deux.direHeure(p.heure))") }
        let suite = m.prochain.map { p -> String in
            let q = Deux.quand(p.jour, x.auj)
            return x.chezMoi ? (q.hasPrefix("le ") ? "jusqu’au \(q.dropFirst(3))" : "jusqu’à \(q)") : "retour \(q)"
        }
        return (x.chezMoi ? "Chez toi" : "Chez \(x.x.autre)", suite ?? "")
    }

    /// Sa tête, et la maison où il dort ce soir.
    private func tetes(_ x: GroupeDeux, _ m: MaisonsDeux, _ taille: CGFloat) -> some View {
        TetesDeux(enfants: Array(x.enfants.prefix(2)), taille: taille, ecart: 0.4, point: x.attente != nil)
            .overlay(alignment: .bottomTrailing) {
                if x.g != nil { MaisonDeux(nom: m.de(x.chezMoi), large: taille * 0.62, haut: taille * 0.56).offset(x: taille * 0.2, y: taille * 0.07) }
            }
    }

    // ── Moyen ──

    private func large(_ x: GroupeDeux, _ m: MaisonsDeux, _ u: CGFloat) -> some View {
        let d = x.dire(court: false), grand = x.g == nil
        return VStack(spacing: 9 * u) {
            HStack(spacing: 13 * u) {
                scene(x, m, 0.74 * u, relais: (grand ? 1.12 : 0.72) * u)
                VStack(alignment: .leading, spacing: 0) {
                    titre(d.titre, x, (grand ? 18 : 17) * u)
                    if let a = x.attente {
                        AttenteDeux(texte: a, taille: 12.5 * u).padding(.top, 6 * u)
                    } else {
                        Text(d.suite).font(rond((grand ? 13.5 : 13) * u, .semibold)).foregroundStyle(brume).lineLimit(2).minimumScaleFactor(0.85).padding(.top, 2 * u)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            if let g = x.g {
                VStack(spacing: 3 * u) {
                    JoursDeux(auj: x.auj, taille: 11.5 * u, encre: fondVisible ? CouleurDeux.auj : .white, brume: brume)
                    SemaineDeux(g: g, moi: x.moi, auj: x.auj, voulues: x.voulues, haut: 40 * u, taille: 15.5 * u)
                }
            }
        }
        .padding(.horizontal, 15 * u)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(lu(x))
    }

    /// Plusieurs plannings : une semaine par ligne, les jours une seule fois.
    private func grille(_ l: [GroupeDeux], _ m: MaisonsDeux, _ u: CGFloat) -> some View {
        let trois = l.count > 2
        let haut = (trois ? 36 : 47) * u, tete = (trois ? 35 : 45) * u
        // (la colonne des têtes : la plus large, pour que les semaines s'alignent)
        let colonne = tete * (l.contains { $0.plusieurs } ? 1.6 : 1.22)
        return VStack(spacing: 0) {
            HStack(spacing: 8 * u) {
                Color.clear.frame(width: colonne, height: 1)
                JoursDeux(auj: l[0].auj, taille: 11.5 * u, encre: fondVisible ? CouleurDeux.auj : .white, brume: brume)
            }
            .padding(.bottom, 4 * u)
            ForEach(Array(l.enumerated()), id: \.offset) { i, x in
                Vers("deux/\(x.id)") {
                    HStack(spacing: 8 * u) {
                        tetes(x, m, tete).frame(width: colonne, alignment: .leading)
                        if let g = x.g {
                            SemaineDeux(g: g, moi: x.moi, auj: x.auj, voulues: x.voulues, haut: haut, taille: (trois ? 13.5 : 15) * u)
                        } else {
                            Text(x.attente ?? "Le planning reste à choisir avec \(x.x.autre)").font(rond(12.5 * u, .semibold)).foregroundStyle(brume)
                                .lineLimit(2).minimumScaleFactor(0.85).frame(maxWidth: .infinity, minHeight: haut, alignment: .leading)
                        }
                    }
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(lu(x))
                .background(RoundedRectangle(cornerRadius: 12 * u, style: .continuous).fill(.white.opacity(fondVisible ? 0.54 : 0.09)))
                .padding(.top, i == 0 ? 0 : (trois ? 6 : 9) * u)
            }
        }
        .padding(.horizontal, 15 * u)
    }

    /// Ce que VoiceOver lit.
    private func lu(_ x: GroupeDeux) -> String {
        let d = x.dire(court: false)
        return [d.titre, d.suite, x.attente].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ". ")
    }

    // ── Rien à montrer (ou un planning que quelqu'un de la maison garde pour lui : on ne le dit pas) ──

    private func invite(_ m: MaisonsDeux, _ u: CGFloat) -> some View {
        let mise = petit ? AnyLayout(VStackLayout(spacing: 9 * u)) : AnyLayout(HStackLayout(spacing: 16 * u))
        return mise {
            RelaisDeux(enfants: [], de: m.mienne, vers: m.autre, k: (petit ? 0.95 : 1.15) * u)
            VStack(alignment: petit ? .center : .leading, spacing: 2 * u) {
                Text("Ses deux maisons").font(rond((petit ? 15 : 18) * u, .heavy)).foregroundStyle(encre)
                Text("Pour un enfant qui vit entre deux maisons").font(rond((petit ? 12 : 13.5) * u, .semibold)).foregroundStyle(brume).lineLimit(2).minimumScaleFactor(0.85)
            }
            .multilineTextAlignment(petit ? .center : .leading)
        }
        .padding(.horizontal, (petit ? 12 : 18) * u)
    }
}

// ───────── La famille d'exemple ─────────

extension DeuxEtat {
    /// Tom (et Léa), une semaine sur deux : chez moi (ou chez Papa), et il change de maison dans `dans` jours.
    static func exemple(_ date: Date, dans: Int = 3, chezMoi: Bool = true, fratrie: Bool = false, cycle: String? = nil, demandes: [Demande] = [], maison: String = "maison", sans: Bool = false) -> DeuxEtat {
        let auj = Deux.jour(date, .current), s = Deux.jourSemaine(auj)
        var c = Array(repeating: Character("a"), count: 14)
        for i in 0..<14 { c[(s + i) % 14] = ((i - dans) % 14 + 14) % 14 < 7 ? (chezMoi ? "b" : "a") : (chezMoi ? "a" : "b") }
        func enfant(_ a: String, _ n: String, _ couleur: String, _ cycle: String) -> Enfant {
            Enfant(id: a, n: n, c: couleur, lien: "l", cote: "a", decide: true, prive: true, autre: "Papa",
                   rythme: sans ? nil : Rythme(cycle: cycle, ref: Deux.ecrire(auj - s), heure: "16:30", lieu: "ecole", vacances: "rythme", premiere: "a", annee: 2026),
                   relie: true, demandes: demandes, a: a)
        }
        var l = [enfant("exemple:ex-5", "Tom", "mousse", String(c))]
        if fratrie { l.append(enfant("exemple:ex-4", "Léa", "peche", cycle ?? String(c))) }
        return DeuxEtat(maison: maison, enfants: l)
    }
}

extension EntreeDeux {
    /// Dans la galerie des widgets : il est chez moi, encore trois jours.
    static var exemple: EntreeDeux {
        let d = Calendar.current.date(bySettingHour: 18, minute: 0, second: 0, of: Date()) ?? Date()
        return EntreeDeux(date: d, etat: .exemple(d))
    }
}
