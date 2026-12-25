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
            .fond(f) { Theme.lavande }
            // toucher à côté d'un proche : la maison (avant, sur l'écran d'accueil, l'appli s'ouvrait là où on l'avait
            // laissée) ; seul sur l'écran verrouillé : l'invitation
            .widgetURL(Partage.lien(seul && f.surEcranVerrouille ? "inviter" : "maison"))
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
                VStack(spacing: 1) {
                    ZStack(alignment: .bottomTrailing) {
                        ZStack {
                            AccessoryWidgetBackground()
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
                                .font(.system(size: 9, weight: .bold))
                                .frame(width: 16, height: 16)
                                .background(Circle().fill(.black.opacity(0.55)))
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
            Label("Ma famille", systemImage: "person.2.fill").font(.headline).lineLimit(1)
            Text("Invite tes proches dans NIDOO").font(.caption).lineLimit(2)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// « Léa : Au top · Papa : Fatigue » ; à plus de deux, la ligne au-dessus de l'heure est trop courte (« Mamie Jo :
    /// Nostalgie · Papa : Str… ») : la première, et « +3 ».
    private func humeursEnLigne(_ etat: Etat) -> String {
        let dits = etat.autres.compactMap { m -> String? in
            guard let nom = Mots.nomHumeur(m.h) else { return nil }
            return "\(m.n) : \(nom)"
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
                .background(Circle().fill(Color.white.opacity(0.85)))
            Text(n > 1 ? "autres" : "autre").font(rond(serre ? 10 : 11, .semibold)).foregroundStyle(Theme.brume).lineLimit(1)
        }
        .frame(maxWidth: .infinity)
    }

    private func entete(_ etat: Etat) -> some View {
        HStack(spacing: 5) {
            Text(etat.famille.n).font(rond(15)).foregroundStyle(Theme.encre).lineLimit(1)
            Spacer(minLength: 4)
            Art("picto-etoile").frame(width: 15, height: 15)
            Text("\(etat.famille.e)").font(rond(13)).foregroundStyle(Theme.violetFonce)
        }
    }

    private func pied(_ etat: Etat) -> some View {
        let envoi = e.local.envoi.flatMap { e.local.vientDEnvoyer(a: $0.a, date: e.date) ? etat.membre($0.a) : nil }
        return Group {
            if let envoi {
                Label("Envoyé à \(envoi.n)", systemImage: "heart.fill").foregroundStyle(Theme.rose)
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
            Text(m.id == etat.moi ? "Moi" : m.n)
                .font(rond(serre ? 10 : 11, .semibold))
                .foregroundStyle(Theme.encre)
                .lineLimit(1)
                .minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity)
        // soi-même, ou un proche sans téléphone (il ne verrait pas le « je pense à toi ») : juste sa tête
        if m.id == etat.moi || !m.tel {
            dessin
        } else {
            Button(intent: EnvoyerAttention(a: m.id, k: "coeur")) { dessin }.buttonStyle(.plain)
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
                HStack(alignment: .top, spacing: 2) {
                    ForEach(gens) { m in personne(etat, m, taille: 48) }
                }
                .frame(maxHeight: .infinity)
                pied(etat)
            } else {
                // à six ou plus : deux rangées, les prénoms en entier (sur une seule ligne : « Jean-B… », « Clément… » ; les
                // 20 familles, 22 déc.). Les têtes prennent la hauteur qu'il y a, du petit iPhone au Pro Max.
                ViewThatFits(in: .vertical) {
                    deuxRangees(etat, gens, reste, taille: 38)
                    deuxRangees(etat, gens, reste, taille: 34)
                    deuxRangees(etat, gens, reste, taille: 30)
                    deuxRangees(etat, gens, reste, taille: 26)
                }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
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

    private func grand(_ etat: Etat) -> some View {
        // deux rangées de quatre ; plus de huit : sept têtes et « +N »
        let (membres, reste) = visibles(etat, 8)
        let places = membres.count + (reste > 0 ? 1 : 0)
        return VStack(alignment: .leading, spacing: 9) {
            entete(etat)
            ForEach(Array(stride(from: 0, to: places, by: 4)), id: \.self) { debut in
                HStack(alignment: .top, spacing: 2) {
                    ForEach(debut..<(debut + 4), id: \.self) { i in
                        if i < membres.count {
                            personne(etat, membres[i], taille: 54)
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
                .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.white.opacity(0.85)))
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
            Toggle(isOn: false, intent: CocherTache(id: c.id)) {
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
        .frame(maxHeight: 40)
        .background(RoundedRectangle(cornerRadius: 14, style: .continuous).fill(Color.white.opacity(0.85)))
    }
}

/// Mon humeur : la dire à la famille d'un toucher.
struct VueHumeur: View {
    let e: Entree
    let f: WidgetFamily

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
                        Text("Comment tu te sens ?").font(Txt.titre(f)).foregroundStyle(Theme.encre)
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
            .fond(f) { Theme.miel }
            // à côté des humeurs : la maison (avant, l'appli s'ouvrait là où on l'avait laissée)
            .widgetURL(Partage.lien("maison"))
        } else {
            VueVide(e: e, f: f, titre: "Mon humeur")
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
                Text("Humeur").font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.85)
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
        Button(intent: PageHumeur(page: page)) {
            Image(systemName: symbole)
                .font(.system(size: 10, weight: .heavy))
                .foregroundStyle(Theme.encre.opacity(0.72))
                .frame(width: 22, height: 22)
                .background(Circle().fill(Color.white.opacity(0.85)))
        }
        .buttonStyle(.plain)
    }

    /// Sur l'écran verrouillé (20 déc.) : mon humeur du jour, en symbole ; le toucher ouvre NIDOO pour la changer.
    private func cercle(_ mienne: String?) -> some View {
        ZStack {
            AccessoryWidgetBackground()
            VStack(spacing: 0) {
                Image(systemName: VueFamille.symbole(mienne) ?? "face.smiling").font(.system(size: 19, weight: .semibold))
                Text(Mots.nomHumeur(mienne) ?? "Humeur ?")
                    .font(.system(size: 9, weight: .bold, design: .rounded))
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
        return Button(intent: ChoisirHumeur(h: h.cle)) {
            VStack(spacing: 1) {
                Art("humeur-\(h.cle)").frame(height: petit ? 27 : 29)
                Text(h.nom)
                    .font(rond(petit ? 8.5 : 9.5, .bold))
                    .foregroundStyle(Theme.encre)
                    .lineLimit(1)
                    .minimumScaleFactor(0.75)
                    .padding(.horizontal, 5)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 4)
            .background(
                RoundedRectangle(cornerRadius: 13, style: .continuous)
                    .fill(active ? Theme.vert.opacity(0.16) : Color.white.opacity(0.82))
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
    }
}

/// Un tirage du jour parmi les photos destinées au widget.
struct VuePhoto: View {
    let e: Entree
    let f: WidgetFamily

    var body: some View {
        if let etat = e.etat {
            Group {
                if let p = etat.photo {
                    photo(p, etat: etat)
                } else {
                    aucune
                }
            }
            .bandeau(e)
            .widgetURL(Partage.lien("fil"))
        } else {
            VueVide(e: e, f: f, titre: "Notre photo")
        }
    }

    private var aucune: some View {
        VStack(spacing: 5) {
            Image(systemName: "camera.fill").font(.system(size: 26, weight: .semibold)).foregroundStyle(Theme.violet)
            Text("Pas encore de photo").font(rond(13.5)).foregroundStyle(Theme.encre).multilineTextAlignment(.center)
            Text("Relève le défi photo et mets-la sur les widgets")
                .font(rond(10.5, .medium)).foregroundStyle(Theme.brume).multilineTextAlignment(.center).lineLimit(3)
        }
        .padding(14)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .fond(f) { Theme.lavande }
    }

    private var petit: Bool { f == .systemSmall }

    private func photo(_ p: Etat.Photo, etat: Etat) -> some View {
        let auteur = p.de == etat.moi ? "Toi" : (etat.membre(p.de)?.n ?? "La famille")
        let texte = [p.l, p.d].compactMap { $0?.trimmingCharacters(in: .whitespacesAndNewlines) }
            .first { !$0.isEmpty } ?? "En famille"
        let date = Temps.date(p.q)?.formatted(.dateTime.locale(Locale(identifier: "fr_FR")).day().month(.abbreviated).year())
        return VStack(spacing: 0) {
            GeometryReader { cadre in
                image(p)
                    .frame(width: cadre.size.width, height: cadre.size.height)
                    .clipShape(RoundedRectangle(cornerRadius: petit ? 13 : 18, style: .continuous))
                    .accessibilityLabel("Photo de \(auteur)")
            }
            HStack(spacing: petit ? 2 : 8) {
                VStack(alignment: .leading, spacing: 0) {
                    Text(texte)
                        .font(.custom("Noteworthy-Bold", fixedSize: petit ? 14 : 22))
                        .lineLimit(petit ? 1 : 2)
                        .minimumScaleFactor(0.82)
                        .foregroundStyle(Color(hex: 0x432E49))
                    Text([auteur, date].compactMap { $0 }.joined(separator: " · "))
                        .font(rond(petit ? 10 : 12, .medium))
                        .foregroundStyle(Color(hex: 0x705D70))
                        .lineLimit(1)
                        .minimumScaleFactor(0.8)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                if let aime = p.aime, e.apercu || e.photo?.id == p.id {
                    coeur(p.id, aime: aime)
                }
            }
            .padding(.leading, petit ? 6 : 8)
            .padding(.trailing, petit ? 0 : 6)
            .frame(height: petit ? 46 : 84)
        }
        .padding(.horizontal, petit ? 7 : 12)
        .padding(.top, petit ? 7 : 12)
        .fond(f) { Color(hex: 0xFFFAF1) }
    }

    private func coeur(_ id: String, aime: Bool) -> some View {
        Button(intent: CoeurPhoto(photo: id, aimer: !aime)) {
            Image(systemName: aime ? "heart.fill" : "heart")
                .font(.system(size: petit ? 18 : 23, weight: .semibold))
                .foregroundStyle(Color(hex: aime ? 0xFFFFFF : 0xB52656))
                .frame(width: petit ? 34 : 44, height: petit ? 34 : 44)
                .background(Circle().fill(Color(hex: aime ? 0xD73565 : 0xFFE5EA)))
                .frame(width: 44, height: 44)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(aime ? "Retirer mon cœur" : "Envoyer un cœur")
    }

    private func image(_ p: Etat.Photo) -> some View {
        ZStack {
            if let r = e.photo, r.id == p.id {
                Image(uiImage: r.image).resizable().couleurs().scaledToFill()
            } else if e.apercu {
                // la galerie des widgets : une photo d'exemple dessinée
                ZStack(alignment: .bottom) {
                    Theme.azur
                    Image("pied-ex-4").resizable().couleurs().scaledToFit().padding(.top, 18).padding(.horizontal, 30)
                }
            } else {
                // la photo n'est pas encore là (réseau) : le défi en attendant
                ZStack {
                    Theme.lavande
                    Image(systemName: "photo").font(.system(size: 30, weight: .semibold)).foregroundStyle(Theme.violet.opacity(0.6))
                }
            }
        }
    }
}
