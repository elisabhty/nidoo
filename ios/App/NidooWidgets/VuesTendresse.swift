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

/// « Où sont mes proches ? » (Elisa, 21 et 26 novembre) : la carte de Plans avec la tête de chacun, là où il a choisi
/// de partager sa position ; à côté (ou dessous), qui est où et depuis quand ; et « Je suis en route » d'un toucher.
/// Sans réseau pour la carte : la liste seule, comme avant.
struct VueOu: View {
    let e: Entree
    let f: WidgetFamily
    @Environment(\.widgetContentMargins) private var margesWidget

    var body: some View {
        if let etat = e.etat {
            let gens = lignes(etat)
            let autres = gens.filter { $0.m.id != etat.moi }
            // personne d'autre, mais je partage la mienne : ma position, sur la carte et en toutes lettres (Elisa, 20 déc.)
            let seul = autres.isEmpty
            let montres = seul ? gens.filter { $0.m.id == etat.moi } : autres
            Group {
                if montres.isEmpty {
                    vide
                } else if let carte = e.carte {
                    avecCarte(etat, autres: montres, tous: gens, carte: carte, seul: seul)
                } else {
                    liste(etat, autres: montres, tous: gens, seul: seul)
                }
            }
            .widgetURL(Partage.lien("ouest"))
        } else {
            VueVide(e: e, f: f, titre: "Où sont mes proches ?")
        }
    }

    private var grand: Bool { f == .systemLarge }
    /// la marge du widget (la galerie d'aperçus met la sienne : 16)
    private var marge: CGFloat { Contexte.galerie ? 16 : margesWidget.leading }
    /// le bouton « Je suis en route » : seulement si le serveur sait le faire, et pas sur le petit
    private func avecBouton(_ etat: Etat) -> Bool { etat.en_route == true && f != .systemSmall }

    // ───────── Avec la carte ─────────

    @ViewBuilder
    private func avecCarte(_ etat: Etat, autres: [ProchePlace], tous: [ProchePlace], carte: CarteRendue, seul: Bool = false) -> some View {
        let bouton = avecBouton(etat) && !seul
        switch f {
        case .systemSmall:
            // en bas à droite : le logo de Plans, en bas à gauche, reste visible
            // sur un collage, chaque ville a déjà son nom ; à 5 villes ou plus, « +N ailleurs » prend la place
            VStack(alignment: .trailing, spacing: 0) {
                Spacer(minLength: 0)
                // sur les plus petits iPhone, le mot mordait sur le logo de Plans : la flèche seule (les 20 familles, 22 déc.)
                if !carte.collage && carte.ailleurs.isEmpty { etiquette(seul ? "Moi" : "Proches", court: !seul && carte.taille.width < 150) }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
            .bandeau(e)
            .fond(f) { CarteTetes(carte: carte, gens: tous, moi: etat.moi, tete: 30) }
        case .systemMedium:
            HStack(spacing: 0) {
                Color.clear.frame(width: max(carte.taille.width - marge + 12, 0))
                VStack(alignment: .leading, spacing: 6) {
                    titre
                    rangees(etat, autres, bouton ? 2 : 3)
                    if seul { personneDAutre }
                    Spacer(minLength: 0)
                    if bouton { boutonEnRoute }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .bandeau(e)
            .fond(f) {
                HStack(spacing: 0) {
                    CarteTetes(carte: carte, gens: tous, moi: etat.moi, tete: 30)
                    Theme.azur
                }
            }
        default:
            VStack(alignment: .leading, spacing: 7) {
                Color.clear.frame(height: max(carte.taille.height - marge + 4, 0))
                titre
                rangees(etat, autres, bouton ? 3 : 4)
                if seul { personneDAutre }
                Spacer(minLength: 0)
                if bouton { boutonEnRoute }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .bandeau(e)
            .fond(f) {
                VStack(spacing: 0) {
                    CarteTetes(carte: carte, gens: tous, moi: etat.moi, tete: 36)
                    Theme.azur
                }
            }
        }
    }

    /// Sur le petit, en bas à droite de la carte.
    private func etiquette(_ texte: String, court: Bool = false) -> some View {
        HStack(spacing: 4) {
            Image(systemName: "location.fill").font(.system(size: 9, weight: .bold)).foregroundStyle(Color(hex: 0x2F7FD0))
                .accessibilityLabel(court ? texte : "")
                .accessibilityHidden(!court)
            if !court { Text(texte).font(rond(11.5)).foregroundStyle(Theme.encre).lineLimit(1) }
        }
        .padding(.horizontal, 8)
        .padding(.vertical, 4)
        .background(Capsule().fill(Color.white.opacity(0.9)).shadow(color: Theme.encre.opacity(0.15), radius: 3, y: 1))
    }

    // ───────── Sans carte (pas de réseau pour elle) ─────────

    private func liste(_ etat: Etat, autres: [ProchePlace], tous: [ProchePlace], seul: Bool = false) -> some View {
        let bouton = avecBouton(etat) && !seul
        // les lignes se répartissent dans la hauteur ; le petit en montre trois quand elles tiennent (20 déc. : avant,
        // deux lignes en haut et un grand vide dessous)
        return VStack(alignment: .leading, spacing: 0) {
            titre.padding(.bottom, grand ? Esp.m : Esp.s)
            switch f {
            case .systemSmall:
                ViewThatFits(in: .vertical) {
                    lignesListe(etat, autres, 3)
                    lignesListe(etat, autres, 2)
                }
            case .systemMedium:
                lignesListe(etat, autres, bouton ? 2 : 3)
            default:
                lignesListe(etat, autres, bouton ? 5 : 6)
            }
            if seul { personneDAutre.padding(.top, Esp.s) }
            Spacer(minLength: 0)
            if bouton { boutonEnRoute.padding(.top, Esp.s) }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .bandeau(e)
        .fond(f) { Theme.azur }
    }

    @ViewBuilder
    private func lignesListe(_ etat: Etat, _ autres: [ProchePlace], _ n: Int) -> some View {
        // trop de monde : n lignes et « +N autres » dessous, une ligne de moins seulement si les deux ne tiennent pas
        if autres.count <= n {
            listeDe(etat, autres, autres.count)
        } else {
            ViewThatFits(in: .vertical) {
                listeDe(etat, autres, n)
                listeDe(etat, autres, n - 1)
            }
        }
    }

    private func listeDe(_ etat: Etat, _ autres: [ProchePlace], _ k: Int) -> some View {
        let trop = autres.count > k
        let montres = Array(autres.prefix(k).enumerated())
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(montres, id: \.element.id) { i, x in
                Group {
                    if f == .systemLarge { ligne(etat, x) } else { ligneCourte(etat, x) }
                }
                .ecartDessous(i == montres.count - 1 && !trop, min: grand ? Esp.s : 6, max: grand ? Esp.l : Esp.m)
            }
            if trop { plus(autres.count - montres.count).padding(.top, Esp.xs) }
        }
    }

    /// Les lignes sous (ou à côté de) la carte : n au plus ; au-delà, « +N autres » dessous s'il tient. Sinon les n
    /// lignes seules (la carte montre déjà tout le monde) plutôt qu'une ligne de moins.
    @ViewBuilder
    private func rangees(_ etat: Etat, _ autres: [ProchePlace], _ n: Int) -> some View {
        if autres.count <= n {
            // tous, plus serrés s'il le faut, sinon un de moins : jamais « Je suis en route » poussé hors du cadre
            ViewThatFits(in: .vertical) {
                paquet(etat, autres, autres.count, plus: false)
                paquet(etat, autres, autres.count, plus: false, serre: true)
                paquet(etat, autres, max(autres.count - 1, 1), plus: autres.count > 1, serre: true)
            }
        } else {
            ViewThatFits(in: .vertical) {
                paquet(etat, autres, n, plus: true)
                paquet(etat, autres, n, plus: true, serre: true)
                paquet(etat, autres, n, plus: false)
                paquet(etat, autres, n, plus: false, serre: true)
                paquet(etat, autres, n - 1, plus: true)
            }
        }
    }

    private func paquet(_ etat: Etat, _ autres: [ProchePlace], _ k: Int, plus avecPlus: Bool, serre: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: serre ? 3 : grand ? 7 : 6) {
            ForEach(Array(autres.prefix(k))) { x in
                if f == .systemLarge { ligne(etat, x, tete: serre ? 30 : 36) } else { ligneCourte(etat, x) }
            }
            if avecPlus { plus(autres.count - k) }
        }
    }

    /// « +9 autres », ou en grand « Voir les 9 autres dans NIDOO ».
    private func plus(_ k: Int) -> some View {
        VoirPlus(texte: grand ? (k > 1 ? "Voir les \(k) autres dans NIDOO" : "Voir le dernier dans NIDOO") : "+\(k) autre\(k > 1 ? "s" : "")", chemin: "ouest")
    }

    /// Personne ne partage sa position, moi non plus : le dire, et que le toucher ouvre la Carte pour partager la mienne.
    private var vide: some View {
        VStack(alignment: .leading, spacing: 6) {
            titre
            Spacer(minLength: 0)
            Text("Personne ne partage sa position pour l’instant.")
                .font(rond(12, .medium)).foregroundStyle(Theme.brume).lineLimit(3).minimumScaleFactor(0.9)
            HStack(spacing: 3) {
                Text(f == .systemSmall ? "Partager la mienne" : "Partager ma position").font(Txt.lien).lineLimit(1)
                Image(systemName: "chevron.right").font(.system(size: 10, weight: .bold))
            }
            .foregroundStyle(Theme.violet)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .bandeau(e)
        .fond(f) { Theme.azur }
    }

    /// Sous ma position, quand je suis seul à partager la mienne.
    private var personneDAutre: some View {
        Text(f == .systemSmall ? "Personne d’autre pour l’instant" : "Personne d’autre ne partage sa position pour l’instant.")
            .font(rond(11, .medium)).foregroundStyle(Theme.brume).lineLimit(2).minimumScaleFactor(0.85)
    }

    private var titre: some View {
        HStack(spacing: 5) {
            Image(systemName: "location.fill").font(.system(size: grand ? 13 : 11, weight: .bold)).foregroundStyle(Color(hex: 0x2F7FD0))
            // la question entière si elle tient ; sur un petit iPhone : « Mes proches »
            ViewThatFits(in: .horizontal) {
                if f != .systemSmall { Text("Où sont mes proches\u{00A0}?").lineLimit(1) }
                if f == .systemMedium { Text("Où sont mes proches\u{00A0}?").font(rond(12.5)).lineLimit(1) }
                Text("Mes proches").font(rond(f == .systemMedium ? 13.5 : 14)).lineLimit(1)
            }
            .font(Txt.titre(f)).foregroundStyle(Theme.encre)
        }
    }

    // ───────── Le bouton ─────────

    @ViewBuilder
    private var boutonEnRoute: some View {
        if e.local.vientDEnvoyer(a: "tous", k: "en_route", date: e.date) {
            Pilule(teinte: Theme.vert) {
                Label("C’est envoyé", systemImage: "checkmark")
                    .font(rond(grand ? 14 : 13)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.75)
            }
            .transition(.scale.combined(with: .opacity))
        } else {
            Button(intent: PrevenirEnRoute()) {
                Pilule {
                    HStack(spacing: 6) {
                        Image(systemName: "car.fill").font(.system(size: grand ? 13 : 12, weight: .bold)).foregroundStyle(Theme.peche)
                        Text("Je suis en route").font(rond(grand ? 14 : 13)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.75)
                    }
                }
            }
            .buttonStyle(.plain)
        }
    }

    // ───────── Les lignes ─────────

    /// Les autres d'abord, moi à la fin ; jamais un partage pour un temps déjà fini. Parmi les autres (20 déc., comme
    /// les maquettes) : ce qui vient de bouger (10 min), puis ceux d'une autre ville, puis ceux de la mienne, et les
    /// positions de plus de 12 h en dernier ; à égalité, la plus récente d'abord.
    private func lignes(_ etat: Etat) -> [ProchePlace] {
        let ps = (etat.positions ?? []).filter { !$0.finie(e.date) && etat.membre($0.id) != nil }
        let zones = CarteProches.zones(ps, moi: etat.moi)
        var ou: [String: (ville: String?, km: Int)] = [:]
        if let ici = zones.first {
            for z in zones.dropFirst() {
                let d = Int(CarteProches.km(ici.centre, z.centre).rounded())
                for p in z.positions { ou[p.id] = (z.ville, d) }
            }
        }
        let tous = ps.compactMap { p in etat.membre(p.id).map { ProchePlace(m: $0, p: p, ville: ou[p.id]?.ville, km: ou[p.id]?.km) } }
        func age(_ x: ProchePlace) -> Double { Temps.date(x.p.q).map { e.date.timeIntervalSince($0) } ?? .infinity }
        func rang(_ x: ProchePlace) -> Int {
            let a = age(x)
            return a <= 600 ? 0 : a >= 12 * 3600 ? 3 : x.km != nil ? 1 : 2
        }
        let autres = tous.filter { $0.m.id != etat.moi }.sorted { (rang($0), age($0)) < (rang($1), age($1)) }
        return autres + tous.filter { $0.m.id == etat.moi }
    }

    /// Où il est : sa rue (ou un de nos lieux) ; dans une autre ville, la ville et la distance (« Bordeaux · 500 km »),
    /// la version la plus longue qui tient.
    @ViewBuilder
    private func ou(_ x: ProchePlace, court: Bool, depuis: String = "") -> some View {
        let t = depuis.isEmpty ? "" : " · \(depuis)"
        if let km = x.km {
            let d = CarteProches.texteKm(km)
            let ville = x.ville ?? x.p.v ?? x.p.libelle
            ViewThatFits(in: .horizontal) {
                if !court { Text("\(x.p.libelle) · \(d)\(t)").lineLimit(1) }
                Text("\(ville) · \(d)\(t)").lineLimit(1)
                Text("\(ville) · \(d)").lineLimit(1)
                Text(ville).lineLimit(1)
            }
        } else {
            // la rue et la ville ; trop long : la rue seule, puis la ville, en entier (« Avenue de la Républi… » ne dit rien)
            ViewThatFits(in: .horizontal) {
                if !court { Text(x.p.libelle + t).lineLimit(1) }
                if !court, !x.p.floue, let rue = x.p.l { Text(rue + t).lineLimit(1) }
                Text((x.p.floue ? x.p.libelle : x.p.v ?? x.p.libelle) + t).lineLimit(1)
                Text(x.p.floue ? x.p.libelle : x.p.v ?? x.p.libelle).lineLimit(1)
            }
        }
    }

    /// « il y a 4 min », « il y a 4 min · jusqu’à 18 h 30 »
    private func quand(_ p: Etat.Position) -> String {
        let depuis = Temps.ilYA(p.q, maintenant: e.date)
        guard let j = p.j, let fin = Temps.date(j) else { return depuis }
        return "\(depuis) · jusqu’à \(Temps.heure(fin))"
    }

    /// Le grand : une tête, le nom, la batterie presque vide, depuis quand ; dessous, où.
    private func ligne(_ etat: Etat, _ x: ProchePlace, tete: CGFloat = 36) -> some View {
        HStack(spacing: 10) {
            Pastille(m: x.m, taille: tete, humeur: false)
            VStack(alignment: .leading, spacing: tete < 36 ? 0 : 1) {
                HStack(spacing: 4) {
                    Text(x.m.id == etat.moi ? "Moi" : x.m.n).font(rond(tete < 36 ? 13 : 14)).foregroundStyle(Theme.encre).lineLimit(1)
                    if let b = x.p.b, b <= 20 {
                        Image(systemName: "battery.25percent").font(.system(size: 10, weight: .bold)).foregroundStyle(Theme.rouge)
                    }
                    Spacer(minLength: 2)
                    Text(quand(x.p)).font(rond(11, .medium)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.8)
                }
                ou(x, court: false).font(rond(tete < 36 ? 11 : 12, .medium)).foregroundStyle(Theme.brume)
            }
        }
    }

    /// Le moyen et le petit : plus serré.
    private func ligneCourte(_ etat: Etat, _ x: ProchePlace) -> some View {
        HStack(spacing: 7) {
            Pastille(m: x.m, taille: f == .systemSmall ? 30 : 28, humeur: false)
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 3) {
                    Text(x.m.id == etat.moi ? "Moi" : x.m.n).font(rond(12.5)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.8)
                        .layoutPriority(1)
                    if let b = x.p.b, b <= 20 {
                        Image(systemName: "battery.25percent").font(.system(size: 9, weight: .bold)).foregroundStyle(Theme.rouge)
                    }
                }
                // où, et depuis quand (« Lyon · 3 h ») : à côté du prénom, l'heure le coupait (« Jean… il y a 48… » ; les 20
                // familles, 22 déc.)
                ou(x, court: f == .systemSmall, depuis: f == .systemSmall ? "" : Temps.depuisCourt(x.p.q, maintenant: e.date))
                    .font(rond(11, .medium)).foregroundStyle(Theme.brume)
            }
        }
    }
}

/// Un proche et sa position.
struct ProchePlace: Identifiable {
    let m: Etat.Membre
    let p: Etat.Position
    /// dans une autre ville que la mienne : laquelle, et à combien de km
    var ville: String? = nil
    var km: Int? = nil
    var id: String { m.id }
}

/// La carte : un ou plusieurs morceaux (le collage de 2 à 4 villes, séparés d'un trait blanc), chacun avec ses têtes ;
/// 5 villes ou plus, « +N ailleurs » en bas à droite.
struct CarteTetes: View {
    let carte: CarteRendue
    let gens: [ProchePlace]
    let moi: String
    var tete: CGFloat = 30

    var body: some View {
        ZStack(alignment: .topLeading) {
            ForEach(Array(carte.morceaux.enumerated()), id: \.offset) { i, mo in
                MorceauTetes(morceau: mo, gens: gens.filter { mo.points[$0.id] != nil }, moi: moi,
                             tete: carte.collage ? mo.tete : tete, etiquette: carte.collage, premier: i == 0)
                    .frame(width: mo.cadre.width, height: mo.cadre.height)
                    .clipped()
                    .offset(x: mo.cadre.minX, y: mo.cadre.minY)
            }
            // les coutures du collage
            ForEach(Array(carte.morceaux.enumerated()), id: \.offset) { _, mo in
                if mo.cadre.minX > 0 {
                    Color.white.frame(width: 2, height: mo.cadre.height).offset(x: mo.cadre.minX - 1, y: mo.cadre.minY)
                }
                if mo.cadre.minY > 0 {
                    Color.white.frame(width: mo.cadre.width, height: 2).offset(x: mo.cadre.minX, y: mo.cadre.minY - 1)
                }
            }
            if !carte.ailleurs.isEmpty {
                // à droite du logo de Plans, qui doit rester visible en bas à gauche : sans les têtes s'il le faut
                ViewThatFits(in: .horizontal) {
                    resume(tetes: true)
                    resume(tetes: false)
                }
                .frame(maxWidth: max(carte.taille.width - 66, 60), alignment: .trailing)
                .frame(width: carte.taille.width, height: carte.taille.height, alignment: .bottomTrailing)
            }
        }
        .frame(width: carte.taille.width, height: carte.taille.height, alignment: .topLeading)
        .clipped()
    }

    /// « +5 ailleurs / dans 4 villes », avec trois têtes.
    private func resume(tetes: Bool) -> some View {
        let loin = gens.filter { carte.ailleurs.contains($0.id) }
        return HStack(spacing: 6) {
            if tetes { PileTetes(gens: loin.map(\.m), moi: moi, taille: 20) }
            VStack(alignment: .leading, spacing: 0) {
                Text("+\(carte.ailleurs.count) ailleurs").font(rond(11.5)).foregroundStyle(Theme.encre).lineLimit(1)
                Text("dans \(carte.villesAilleurs) villes").font(rond(9.5, .semibold)).foregroundStyle(Theme.brume).lineLimit(1)
            }
            .fixedSize()
        }
        .padding(.leading, tetes ? 5 : 9)
        .padding(.trailing, 9)
        .padding(.vertical, 4)
        .background(Capsule().fill(Color.white.opacity(0.95)).shadow(color: Theme.encre.opacity(0.15), radius: 3, y: 1))
        .fixedSize()
        .padding(6)
    }
}

/// Jusqu'à trois têtes qui se chevauchent (la première devant).
struct PileTetes: View {
    let gens: [Etat.Membre]
    let moi: String
    let taille: CGFloat

    var body: some View {
        let vus = Array(gens.prefix(3))
        ZStack(alignment: .leading) {
            ForEach(Array(vus.enumerated().reversed()), id: \.offset) { i, m in
                Pastille(m: m, taille: taille, humeur: false)
                    .overlay(Circle().strokeBorder(m.id == moi ? Theme.violet : Color.white, lineWidth: 1.5))
                    .offset(x: CGFloat(i) * taille * 0.58)
            }
        }
        .frame(width: taille + CGFloat(max(vus.count - 1, 0)) * taille * 0.58, height: taille, alignment: .leading)
    }
}

/// Un morceau de carte : l'instantané, le halo des positions approximatives, et un repère par endroit (deux têtes qui
/// se toucheraient ne font qu'un repère : jusqu'à trois têtes et le nombre) ; sur un collage, le nom de la ville.
struct MorceauTetes: View {
    let morceau: CarteRendue.Morceau
    let gens: [ProchePlace]
    let moi: String
    let tete: CGFloat
    var etiquette = false
    var premier = true

    private struct Repere: Identifiable {
        var gens: [ProchePlace]
        var point: CGPoint
        var id: String { gens[0].id }
    }

    /// La largeur et la hauteur d'un repère de n têtes.
    private func gabarit(_ n: Int) -> CGSize {
        let v = CGFloat(min(n, 3))
        return CGSize(width: tete + (v - 1) * 0.42 * tete + (n > 1 ? 8 : 0), height: tete + 6 + 3 * (v - 1) + (n > 1 ? 4 : 0))
    }

    private var reperes: [Repere] {
        var faits: [Repere] = []
        // moi d'abord, puis du haut vers le bas
        let tries = gens.sorted {
            ($0.id == moi ? 0 : 1, morceau.points[$0.id]?.y ?? 0) < ($1.id == moi ? 0 : 1, morceau.points[$1.id]?.y ?? 0)
        }
        for x in tries {
            guard let pt = morceau.points[x.id] else { continue }
            if let i = faits.firstIndex(where: { r in
                let g = gabarit(r.gens.count)
                return pt.x > r.point.x - tete * 0.9 && pt.x < r.point.x - tete / 2 + g.width + tete * 0.4 && abs(pt.y - r.point.y) < tete * 0.9
            }) {
                faits[i].gens.append(x)
            } else {
                faits.append(Repere(gens: [x], point: pt))
            }
        }
        // un repère large ne sort pas à droite, ni en haut
        return faits.map { r in
            var r = r
            let g = gabarit(r.gens.count)
            r.point.x = min(max(r.point.x, tete / 2 + 2), morceau.cadre.width - 4 - g.width + tete / 2)
            // sous l'étiquette de la ville (collage), au-dessus du bas du morceau
            r.point.y = min(max(r.point.y, g.height + (etiquette ? 26 : 2)), morceau.cadre.height - 4)
            return r
        }
    }

    var body: some View {
        let lesReperes = reperes
        ZStack(alignment: .topLeading) {
            Image(uiImage: morceau.image)
                .resizable()
                .frame(width: morceau.cadre.width, height: morceau.cadre.height)
            ForEach(gens.filter { $0.p.floue && morceau.points[$0.id] != nil }) { x in
                Circle()
                    .fill(Color(hex: 0x5AA3E0, opacite: 0.14))
                    .overlay(Circle().strokeBorder(Color(hex: 0x5AA3E0, opacite: 0.4), lineWidth: 1))
                    .frame(width: diametreHalo(x.p), height: diametreHalo(x.p))
                    .position(morceau.points[x.id] ?? .zero)
            }
            ForEach(lesReperes) { r in
                repere(r)
            }
            if etiquette { nomVille.frame(width: morceau.cadre.width, height: morceau.cadre.height, alignment: .topLeading) }
        }
        .frame(width: morceau.cadre.width, height: morceau.cadre.height, alignment: .topLeading)
    }

    /// Le repère : jusqu'à trois têtes en éventail (moi devant), le nombre s'il y en a plusieurs ; sa pointe sur l'endroit.
    private func repere(_ r: Repere) -> some View {
        let g = gabarit(r.gens.count)
        let vus = Array(r.gens.prefix(3))
        return ZStack(alignment: .topLeading) {
            ForEach(Array(vus.enumerated().reversed()), id: \.offset) { i, x in
                RepereTete(m: x.m, moi: x.m.id == moi, pale: CarteTetes.ancienne(x.p), taille: tete)
                    .offset(x: CGFloat(i) * 0.42 * tete, y: g.height - tete - 6 - CGFloat(i) * 3)
            }
            if r.gens.count > 1 {
                Text("\(r.gens.count)")
                    .font(rond(10.5, .heavy))
                    .foregroundStyle(.white)
                    .padding(.horizontal, 5)
                    .frame(minWidth: 17, minHeight: 17)
                    .background(Capsule().fill(Theme.violetFonce))
                    .overlay(Capsule().strokeBorder(Color.white, lineWidth: 1.5))
                    .frame(width: g.width, alignment: .topTrailing)
            }
        }
        .frame(width: g.width, height: g.height, alignment: .topLeading)
        .position(x: r.point.x - tete / 2 + g.width / 2, y: r.point.y - g.height / 2)
    }

    /// En haut à gauche d'un morceau (le logo de Plans, en bas, reste visible) : la ville, et sa distance à la mienne.
    private var nomVille: some View {
        let ville = morceau.ville ?? "Ici"
        let court = ville.replacingOccurrences(of: "Saint-", with: "St-").replacingOccurrences(of: "Sainte-", with: "Ste-")
        let loin = morceau.km.map { CarteProches.texteKm($0) }
        return ViewThatFits(in: .horizontal) {
            pastille(ville, loin)
            pastille(court, loin)
            pastille(court, nil)
            pastille(String(court.split(separator: "-").first ?? Substring(court)), nil)
        }
        .padding(5)
    }

    private func pastille(_ ville: String, _ loin: String?) -> some View {
        HStack(spacing: 4) {
            if premier {
                Image(systemName: "location.fill").font(.system(size: 8, weight: .bold)).foregroundStyle(Color(hex: 0x2F7FD0))
            }
            Text(ville).font(rond(10.5)).foregroundStyle(Theme.encre).lineLimit(1)
            if let loin {
                Text(loin).font(rond(9.5, .semibold)).foregroundStyle(Theme.brume).lineLimit(1)
            }
        }
        .fixedSize()
        .padding(.horizontal, 7)
        .padding(.vertical, 3)
        .background(Capsule().fill(Color.white.opacity(0.92)).shadow(color: Theme.encre.opacity(0.15), radius: 2, y: 1))
    }

    /// Le halo d'une position approximative : 1 km autour du point si on l'a voulue ainsi, sinon sa précision mesurée
    /// (ni trop petit, ni plus grand que la carte).
    private func diametreHalo(_ p: Etat.Position) -> CGFloat {
        let metres = max(morceau.metresParPoint, 0.1)
        let d = CGFloat(2 * p.rayonFlou / metres)
        let plafond = max(morceau.cadre.width, morceau.cadre.height) * 1.5
        return min(max(d, tete * 1.6), plafond)
    }
}

extension CarteTetes {
    /// Plus de 12 h : peut-être plus vraie.
    static func ancienne(_ p: Etat.Position) -> Bool {
        guard let d = Temps.date(p.q) else { return false }
        return Date().timeIntervalSince(d) > 12 * 3600
    }
}

/// La tête d'un proche sur la carte, avec sa pointe en bas.
struct RepereTete: View {
    let m: Etat.Membre
    let moi: Bool
    let pale: Bool
    let taille: CGFloat

    var body: some View {
        VStack(spacing: -1) {
            Pastille(m: m, taille: taille, humeur: false)
                .overlay(Circle().strokeBorder(moi ? Theme.violet : Color.white, lineWidth: moi ? 2.5 : 2))
                .shadow(color: Theme.encre.opacity(0.28), radius: 3, y: 1.5)
            PointeRepere()
                .fill(moi ? Theme.violet : Color.white)
                .frame(width: 10, height: 7)
        }
        .opacity(pale ? 0.6 : 1)
    }
}

struct PointeRepere: Shape {
    func path(in r: CGRect) -> Path {
        var p = Path()
        p.move(to: CGPoint(x: r.minX, y: r.minY))
        p.addLine(to: CGPoint(x: r.maxX, y: r.minY))
        p.addLine(to: CGPoint(x: r.midX, y: r.maxY))
        p.closeSubpath()
        return p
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
