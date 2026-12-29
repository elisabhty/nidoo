import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// Les widgets de tendresse : un bisou d'un geste, les attentions reçues, la famille, l'humeur du jour.

// (Bisou express et Attentions sont partis le 20 déc., à la demande d'Elisa.)

/// Ma famille : tout le monde, avec son humeur ; toucher quelqu'un lui dit « je pense à toi ».
struct VueFamille: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            let seul = etat.autres.isEmpty
            Group {
                switch f {
                case .accessoryRectangular: if seul { seulVerrou } else { humeurs(etat) }
                case .accessoryInline: Text(seul ? "Invite tes proches" : humeursEnLigne(etat))
                case .systemLarge: grand(etat)
                default: moyen(etat)
                }
            }
            .bandeau(e)
            .privacySensitive()
            .fond(f) { Theme.lavande }
            // toucher à côté d'un proche : la maison (avant, sur l'écran d'accueil, l'appli s'ouvrait là où on l'avait
            // laissée) ; seul sur l'écran verrouillé : l'invitation
            .ouvre(seul && f.surEcranVerrouille ? "inviter" : "maison")
        } else {
            VueVide(e: e, f: f, titre: "Ma famille")
        }
    }

    // ── sur l'écran verrouillé (Elisa, 20 déc.) : les humeurs de la famille ──

    /// Ceux qui ont dit leur humeur aujourd'hui d'abord, moi en dernier.
    private func parHumeur(_ etat: Etat) -> [Etat.Membre] {
        etat.autres.filter { $0.h != nil } + etat.autres.filter { $0.h == nil } + (etat.moiMeme.map { [$0] } ?? [])
    }

    /// Une humeur en symbole : l'écran verrouillé dessine en blanc, les illustrations n'y passeraient pas.
    static func symbole(_ h: String?) -> String? {
        switch h {
        case "heureux": return "sun.max.fill"
        case "serein": return "leaf.fill"
        case "motive": return "bolt.fill"
        case "fete": return "party.popper.fill"
        case "nostalgique": return "sparkles"
        case "bof": return "minus.circle.fill"
        case "fatigue": return "moon.zzz.fill"
        case "malade": return "thermometer.medium"
        case "stresse": return "tornado"
        case "agace": return "cloud.bolt.fill"
        case "triste": return "cloud.rain.fill"
        case "chagrin": return "cloud.heavyrain.fill"
        default: return nil
        }
    }

    private func humeurs(_ etat: Etat) -> some View {
        HStack(alignment: .top, spacing: 4) {
            ForEach(Array(parHumeur(etat).prefix(4))) { m in
                VStack(spacing: 4) {
                    ZStack(alignment: .bottomTrailing) {
                        ZStack {
                            DisqueVerrou()
                            if let image = Persos.image(m) {
                                image.resizable().scaledToFill()
                            } else {
                                Text(String(m.n.prefix(1)).uppercased()).font(.system(size: 14, weight: .bold, design: .rounded))
                            }
                        }
                        .frame(width: 30, height: 30)
                        .clipShape(Circle())
                        if let sym = Self.symbole(m.h) {
                            Image(systemName: sym)
                                .font(.system(size: 10, weight: .bold))
                                .frame(width: 17, height: 17)
                                .background(Circle().fill(.black.opacity(0.72)))
                                .offset(x: 4, y: 3)
                        }
                    }
                    Text(m.id == etat.moi ? "Moi" : Mots.prenomCourt(m.n)).font(.system(size: 10.5, weight: .semibold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.7)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Seul dans la maison, sur l'écran verrouillé : personne dont montrer l'humeur.
    private var seulVerrou: some View {
        VStack(alignment: .leading, spacing: 1) {
            Label(Langue.tr("Ma famille"), systemImage: "person.2.fill").font(.headline).lineLimit(1)
            Text("Invite tes proches dans NIDOO").font(.caption).lineLimit(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// « Léa : Au top · Papa : Fatigue » ; à plus de deux, la ligne au-dessus de l'heure est trop courte (« Mamie Jo :
    /// Nostalgie · Papa : Str… ») : la première, et « +3 ».
    private func humeursEnLigne(_ etat: Etat) -> String {
        let dits = etat.autres.compactMap { m -> String? in
            guard let nom = Mots.nomHumeur(m.h) else { return nil }
            return Langue.tr("\(m.n) : \(nom)")
        }
        guard let premier = dits.first else { return "Pas encore d’humeur aujourd’hui" }
        if dits.count == 2, dits.joined(separator: " · ").count <= 28 { return dits.joined(separator: " · ") }
        return dits.count > 1 ? "\(premier) +\(dits.count - 1)" : premier
    }

    /// Les têtes à montrer, n places au plus : s'il y a plus de monde, la dernière place dit « +N » (moi toujours dedans).
    private func visibles(_ etat: Etat, _ n: Int) -> (gens: [Etat.Membre], reste: Int) {
        guard etat.membres.count > n else { return (etat.membres, 0) }
        var g = Array(etat.membres.prefix(n - 1))
        if let moi = etat.moiMeme, !g.contains(where: { $0.id == moi.id }) { g[g.count - 1] = moi }
        return (g, etat.membres.count - g.count)
    }

    /// « +3 » à la place d'une tête : ceux qui n'ont pas la place (on les voit tous dans l'appli).
    private func enPlus(_ n: Int, taille: CGFloat, serre: Bool = false) -> some View {
        VStack(spacing: serre ? 1 : 3) {
            Text("+\(n)")
                .font(rond(taille * 0.36))
                .foregroundStyle(Theme.violetFonce)
                .frame(width: taille, height: taille)
                .socle(Circle(), .white.opacity(0.85))
            Text(n > 1 ? "autres" : "autre").font(rond(serre ? 10.5 : 12, .semibold)).foregroundStyle(Theme.brume).lineLimit(1)
        }
        .frame(maxWidth: .infinity)
    }

    private func entete(_ etat: Etat) -> some View {
        HStack(spacing: 5) {
            // (plusieurs maisons : sa petite maison devant son nom)
            MarqueMaison(.dessin, 13.5)
            Text(verbatim: etat.famille.n).font(rond(15, .heavy)).foregroundStyle(Theme.encre).lineLimit(1)
            Spacer(minLength: 4)
            HStack(spacing: 3) {
                Art("picto-etoile").frame(width: 15, height: 15)
                Text("\(etat.famille.e)").font(rond(12, .heavy)).monospacedDigit().foregroundStyle(Theme.violetFonce)
            }
            .padding(.horizontal, 7).padding(.vertical, 2).socle(Capsule(), .white.opacity(0.8))
        }
    }

    private func pied(_ etat: Etat) -> some View {
        let envoi = e.local.envoi.flatMap { e.local.vientDEnvoyer(a: $0.a, date: e.date) ? etat.membre($0.a) : nil }
        return Group {
            if let envoi {
                Label(Langue.tr("Envoyé à \(envoi.n)"), systemImage: "heart.fill").foregroundStyle(Theme.rose)
                    .font(rond(11, .semibold))
            } else if etat.autresAvecTelephone.isEmpty {
                // personne pour recevoir un cœur (seul, ou des proches sans téléphone) : on le dit, et on mène à l'invitation
                VoirPlus(texte: etat.autres.isEmpty ? "Invite tes proches dans NIDOO" : "Invite-les à installer NIDOO", chemin: "inviter")
            } else {
                Text("Touche un proche : « je pense à toi »").foregroundStyle(Theme.brume)
                    .font(rond(11, .semibold))
            }
        }
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }

    @ViewBuilder
    private func personne(_ etat: Etat, _ m: Etat.Membre, taille: CGFloat, serre: Bool = false) -> some View {
        let dessin = VStack(spacing: serre ? 1 : 3) {
            Pastille(m: m, taille: taille)
                .overlay(alignment: .topTrailing) {
                    if e.local.vientDEnvoyer(a: m.id, date: e.date) {
                        Art("geste-coeur").frame(width: taille * 0.42, height: taille * 0.42).offset(x: 4, y: -4)
                    }
                }
            Text(verbatim: m.id == etat.moi ? Langue.tr("Moi") : m.n)
                .font(rond(serre ? 10.5 : 12, .semibold))
                .foregroundStyle(Theme.encre)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(verbatim: [m.n, Mots.nomHumeur(m.h).map { Langue.tr($0) }].compactMap { $0 }.joined(separator: ", ")))
        // soi-même, ou un proche sans téléphone (il ne verrait pas le « je pense à toi ») : juste sa tête
        if m.id == etat.moi {
            Vers("humeur") { dessin }.buttonStyle(.plain)
        } else if !m.tel {
            dessin
        } else {
            BoutonChez(intent: EnvoyerAttention(a: m.id, k: "coeur")) { dessin }.buttonStyle(.plain)
        }
    }

    private func moyen(_ etat: Etat) -> some View {
        // toute la famille (Elisa, 20 déc. : « seulement cinq personnes, alors que nous sommes six ») : à six ou plus,
        // les têtes rapetissent pour que chacun tienne sur la ligne
        // (plus de huit : sept têtes et « +N »)
        let (gens, reste) = visibles(etat, 8)
        let places = gens.count + (reste > 0 ? 1 : 0)
        return VStack(alignment: .leading, spacing: 7) {
            entete(etat)
            if places <= 5 {
                // des têtes aussi grandes que la hauteur le permet (elles laissaient du vide, 25 déc.)
                ViewThatFits(in: .vertical) {
                    rangee(etat, gens, taille: places <= 3 ? 74 : places == 4 ? 68 : 59)
                    rangee(etat, gens, taille: places <= 4 ? 60 : 55)
                    rangee(etat, gens, taille: 52)
                    rangee(etat, gens, taille: 46)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                pied(etat)
            } else {
                // à six ou plus : deux rangées, les prénoms en entier (sur une seule ligne : « Jean-B… », « Clément… » ; les
                // 20 familles, 22 déc.). Les têtes prennent la hauteur qu'il y a, du petit iPhone au Pro Max.
                ViewThatFits(in: .vertical) {
                    deuxRangees(etat, gens, reste, taille: 40)
                    deuxRangees(etat, gens, reste, taille: 38)
                    deuxRangees(etat, gens, reste, taille: 34)
                    deuxRangees(etat, gens, reste, taille: 30)
                    deuxRangees(etat, gens, reste, taille: 26)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
    }

    private func rangee(_ etat: Etat, _ gens: [Etat.Membre], taille: CGFloat) -> some View {
        HStack(alignment: .top, spacing: 2) {
            ForEach(gens) { m in personne(etat, m, taille: taille) }
        }
    }

    private func deuxRangees(_ etat: Etat, _ gens: [Etat.Membre], _ reste: Int, taille: CGFloat) -> some View {
        let places = gens.count + (reste > 0 ? 1 : 0)
        let parRang = (places + 1) / 2
        return VStack(spacing: 5) {
            ForEach(0..<2, id: \.self) { r in
                HStack(alignment: .top, spacing: 2) {
                    ForEach((r * parRang)..<((r + 1) * parRang), id: \.self) { i in
                        if i < gens.count {
                            personne(etat, gens[i], taille: taille, serre: true)
                        } else if i == gens.count && reste > 0 {
                            enPlus(reste, taille: taille, serre: true)
                        } else {
                            Color.clear.frame(maxWidth: .infinity, maxHeight: 1)
                        }
                    }
                }
            }
        }
    }

    /// Une ou deux choses à faire, ou rien : la famille prend la place, en plus grand (un grand vide sous « Rien à faire ni à
    /// acheter » ; Elisa, 25 déc. : « optimiser au mieux l'espace »).
    private func grandCalme(_ etat: Etat, _ choses: [Etat.Chose]) -> some View {
        let (membres, reste) = visibles(etat, 8)
        let places = membres.count + (reste > 0 ? 1 : 0)
        let parRang = places <= 2 ? max(1, places) : places == 4 ? 2 : places <= 6 ? 3 : 4
        let large: CGFloat = parRang == 1 ? 150 : parRang == 2 ? (places == 2 ? 142 : 104) : parRang == 3 ? 96 : 76
        return VStack(alignment: .leading, spacing: 9) {
            entete(etat)
            ViewThatFits(in: .vertical) {
                rangs(etat, membres, reste, parRang, large)
                rangs(etat, membres, reste, parRang, large * 0.88)
                rangs(etat, membres, reste, parRang, large * 0.76)
                rangs(etat, membres, reste, parRang, large * 0.64)
                rangs(etat, membres, reste, parRang, large * 0.52)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            pied(etat)
            liste(etat, choses, 2)
        }
    }

    private func rangs(_ etat: Etat, _ gens: [Etat.Membre], _ reste: Int, _ parRang: Int, _ taille: CGFloat) -> some View {
        let places = gens.count + (reste > 0 ? 1 : 0)
        return VStack(spacing: 10) {
            ForEach(Array(stride(from: 0, to: places, by: parRang)), id: \.self) { debut in
                HStack(alignment: .top, spacing: 2) {
                    ForEach(debut..<min(places, debut + parRang), id: \.self) { i in
                        if i < gens.count { personne(etat, gens[i], taille: taille) } else { enPlus(reste, taille: taille) }
                    }
                }
            }
        }
    }

    @ViewBuilder
    private func grand(_ etat: Etat) -> some View {
        let choses = etat.choses("tout")
        if choses.count <= 2 { grandCalme(etat, choses) } else { grandPlein(etat) }
    }

    private func grandPlein(_ etat: Etat) -> some View {
        // jusqu'à cinq sur une rangée, au-delà deux rangées égales (à quatre par rangée, le cinquième restait seul dessous,
        // 25 déc.) ; plus de huit : sept têtes et « +N »
        let (membres, reste) = visibles(etat, 8)
        let places = membres.count + (reste > 0 ? 1 : 0)
        let parRang = places <= 5 ? max(1, places) : (places + 1) / 2
        return VStack(alignment: .leading, spacing: 9) {
            entete(etat)
            ForEach(Array(stride(from: 0, to: places, by: parRang)), id: \.self) { debut in
                HStack(alignment: .top, spacing: 2) {
                    ForEach(debut..<(debut + parRang), id: \.self) { i in
                        if i < membres.count {
                            personne(etat, membres[i], taille: places <= 5 ? 56 : 54)
                        } else if i == membres.count && reste > 0 {
                            enPlus(reste, taille: 54)
                        } else {
                            Color.clear.frame(maxWidth: .infinity, maxHeight: 1)
                        }
                    }
                }
            }
            pied(etat)
            // dessous, ce qu'il reste à faire et à acheter, à cocher d'ici (Elisa, 20 déc. : à la place des attentions) ;
            // autant de lignes qu'il en tient, du petit iPhone au Pro Max, sans jamais dépasser
            let choses = etat.choses("tout")
            ViewThatFits(in: .vertical) {
                liste(etat, choses, 6)
                liste(etat, choses, 5)
                liste(etat, choses, 4)
                liste(etat, choses, 3)
                liste(etat, choses, 2)
                liste(etat, choses, 1)
            }
            // juste sous la famille : collée en bas, la liste laissait un grand vide au milieu (les 20 familles, 22 déc.)
            .frame(maxHeight: .infinity, alignment: .top)
        }
    }

    /// Les n premières lignes ; s'il y en a plus, une petite ligne dessous dit combien il en reste (22 déc. : elle prenait la
    /// place d'une tâche : « Voir les 2 autres » sous une seule, avec de quoi en montrer deux).
    private func liste(_ etat: Etat, _ choses: [Etat.Chose], _ n: Int) -> some View {
        VStack(spacing: 6) {
            if choses.isEmpty {
                HStack(spacing: 8) {
                    Image(systemName: "checkmark.seal.fill").font(.system(size: 17)).foregroundStyle(Theme.vert)
                    Text("Rien à faire ni à acheter").font(rond(12.5, .semibold)).foregroundStyle(Theme.encre).lineLimit(1)
                    Spacer(minLength: 0)
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 8)
                .socle(RoundedRectangle(cornerRadius: 14, style: .continuous), .white.opacity(0.85))
            } else {
                ForEach(Array(choses.prefix(n))) { c in chose(etat, c) }
                if choses.count > n {
                    VoirPlus(texte: choses.count - n > 1 ? "Voir les \(choses.count - n) autres dans NIDOO" : "Voir la dernière dans NIDOO", chemin: "organiser")
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(.leading, Esp.xs)
                }
            }
        }
    }

    /// Une tâche ou une course : la case à cocher, qui s'en occupe, et de quoi il s'agit.
    private func chose(_ etat: Etat, _ c: Etat.Chose) -> some View {
        HStack(spacing: 8) {
            BasculeChez(isOn: false, intent: CocherTache(id: c.id)) {
                Text(c.t).font(Txt.ligne).foregroundStyle(Theme.encre).lineLimit(1)
            }
            .toggleStyle(CaseACocher())
            Spacer(minLength: 2)
            SigneChose(etat: etat, c: c)
            Art(c.k == "course" ? "picto-courses" : "picto-missions").frame(width: 18, height: 18)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        // peu de lignes : elles prennent un peu de la place libre
        .frame(maxHeight: 46)
        .socle(RoundedRectangle(cornerRadius: 14, style: .continuous), .white.opacity(0.85))
    }
}

/// Mon humeur : la dire à la famille d'un toucher.
struct VueHumeur: View {
    let e: Entree
    let f: WidgetFamily
    @Environment(\.surNoir) private var surNoir

    var body: some View {
        if let etat = e.etat {
            let mienne = etat.moiMeme?.h
            Group {
                switch f {
                case .accessoryCircular: cercle(mienne)
                case .systemSmall: petit(mienne)
                default:
                    VStack(alignment: .leading, spacing: Esp.s) {
                        // (sans « La famille le voit » à droite, Elisa, 17 déc. : l'humeur entourée dit déjà que c'est noté)
                        HStack(spacing: 6) {
                            Text("Comment tu te sens ?").font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).layoutPriority(1)
                            Spacer(minLength: 0)
                            MarqueMaison()
                        }
                        ForEach(0..<2, id: \.self) { ligne in
                            HStack(spacing: Esp.s) {
                                ForEach(0..<4, id: \.self) { colonne in
                                    bouton(Mots.humeurs[ligne * 4 + colonne], choisie: mienne)
                                }
                            }
                        }
                    }
                }
            }
            .bandeau(e)
            .privacySensitive()
            .fond(f) { Theme.miel }
            .ouvre("humeur")
        } else {
            VueVide(e: e, f: f, titre: "Mon humeur", destination: "humeur")
        }
    }

    /// Le petit : quatre humeurs par page, deux par deux ; deux flèches montrent les autres (Elisa, 20 déc. : « pouvoir
    /// voir tous les états »). On ouvre sur la page de la mienne.
    private func petit(_ mienne: String?) -> some View {
        let toutes = Mots.humeurs
        let parPage = 4
        let pages = max(1, (toutes.count + parPage - 1) / parPage)
        let laMienne = toutes.firstIndex(where: { $0.cle == mienne }).map { $0 / parPage } ?? 0
        let page = min(max(e.local.pageHumeur ?? laMienne, 0), pages - 1)
        let choix = Array(toutes[(page * parPage)..<min(toutes.count, (page + 1) * parPage)])
        return VStack(alignment: .leading, spacing: Esp.s) {
            HStack(spacing: Esp.xs) {
                // (« Ton humeur » était coupé, « Ton hume… », sur tous les iPhone sauf le Pro Max)
                MarqueMaison(.dessin, 11.5)
                Text("Humeur").font(Txt.titre(f)).foregroundStyle(Theme.texte).lineLimit(1).minimumScaleFactor(0.7)
                Spacer(minLength: 2)
                if pages > 1 {
                    fleche("chevron.left", vers: (page - 1 + pages) % pages)
                    fleche("chevron.right", vers: (page + 1) % pages)
                }
            }
            VStack(spacing: 6) {
                ForEach(0..<2, id: \.self) { ligne in
                    HStack(spacing: 6) {
                        ForEach(0..<2, id: \.self) { colonne in
                            let i = ligne * 2 + colonne
                            if i < choix.count {
                                bouton(choix[i], choisie: mienne, petit: true)
                            } else {
                                Color.clear.frame(maxWidth: .infinity, maxHeight: 1)
                            }
                        }
                    }
                }
            }
            // la page suivante arrive en glissant, comme si on faisait défiler
            .id(page)
            .transition(.push(from: .trailing))
        }
    }

    private func fleche(_ symbole: String, vers page: Int) -> some View {
        BoutonChez(intent: PageHumeur(page: page)) {
            Image(systemName: symbole)
                .font(.system(size: 10, weight: .heavy))
                .foregroundStyle(Theme.encre.opacity(0.72))
                .frame(width: 22, height: 22)
                .socle(Circle(), .white.opacity(0.85))
        }
        .buttonStyle(.plain)
    }

    /// Sur l'écran verrouillé (20 déc.) : mon humeur du jour, en symbole ; le toucher ouvre NIDOO pour la changer.
    private func cercle(_ mienne: String?) -> some View {
        ZStack {
            DisqueVerrou()
            VStack(spacing: 0) {
                Image(systemName: VueFamille.symbole(mienne) ?? "face.smiling").font(.system(size: 20, weight: .bold))
                Text(Mots.nomHumeur(mienne) ?? "Humeur ?")
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
            }
            .padding(.horizontal, 5)
        }
    }

    /// Une humeur : son visage et son nom, qui tient toujours dans la case (de l'air de chaque côté ; « Coup de mou » touchait
    /// le bord, Elisa, 20 déc.). Choisie : un contour et une coche verts, qui arrivent d'un petit rebond.
    private func bouton(_ h: (cle: String, nom: String, couleur: UInt32), choisie: String?, petit: Bool = false) -> some View {
        let active = choisie == h.cle
        return BoutonChez(intent: ChoisirHumeur(h: h.cle)) {
            VStack(spacing: 1) {
                Art("humeur-\(h.cle)").frame(height: petit ? 27 : 29)
                Text(h.nom)
                    .font(rond(petit ? 9.5 : 10.5, .bold))
                    .foregroundStyle(Theme.encre)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
                    .padding(.horizontal, 5)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 4)
            .background(
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(active ? (surNoir ? Color(hex: 0xDCF2E3) : Theme.vert.opacity(0.20)) : Color.white.opacity(0.7))
            )
            .overlay(
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .strokeBorder(Theme.vert, lineWidth: active ? 2 : 0)
            )
            .overlay(alignment: .topTrailing) {
                if active {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 14, weight: .bold))
                        .symbolRenderingMode(.palette)
                        .foregroundStyle(.white, Theme.vert)
                        .background(Circle().fill(Color.white).padding(1.5))
                        .offset(x: 4, y: -4)
                        .transition(.scale(scale: 0.2).combined(with: .opacity))
                }
            }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(h.nom)
        .accessibilityAddTraits(active ? .isSelected : [])
    }
}
