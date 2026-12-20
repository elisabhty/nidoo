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
            Group {
                switch f {
                case .accessoryRectangular: humeurs(etat)
                case .accessoryInline: Text(humeursEnLigne(etat))
                case .systemLarge: grand(etat)
                default: moyen(etat)
                }
            }
            .bandeau(e)
            .fond(f) { Theme.lavande }
            .widgetURL(f.surEcranVerrouille ? Partage.lien("maison") : nil)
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
                    Text(m.id == etat.moi ? "Moi" : m.n).font(.system(size: 10.5, weight: .semibold, design: .rounded)).lineLimit(1).minimumScaleFactor(0.7)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// « Léa : Au top · Papa : Fatigue »
    private func humeursEnLigne(_ etat: Etat) -> String {
        let dits = etat.autres.compactMap { m -> String? in
            let autres = ["bof": "Bof", "malade": "Pas en forme", "agace": "Agacé", "chagrin": "Triste"]
            guard let h = m.h, let nom = Mots.humeurs.first(where: { $0.cle == h })?.nom ?? autres[h] else { return nil }
            return "\(m.n) : \(nom)"
        }
        return dits.isEmpty ? "Pas encore d’humeur aujourd’hui" : dits.prefix(2).joined(separator: " · ")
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
            } else {
                Text("Touche un proche : « je pense à toi »").foregroundStyle(Theme.brume)
            }
        }
        .font(rond(11, .semibold))
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }

    @ViewBuilder
    private func personne(_ etat: Etat, _ m: Etat.Membre, taille: CGFloat) -> some View {
        let dessin = VStack(spacing: 3) {
            Pastille(m: m, taille: taille)
                .overlay(alignment: .topTrailing) {
                    if e.local.vientDEnvoyer(a: m.id, date: e.date) {
                        Art("geste-coeur").frame(width: taille * 0.42, height: taille * 0.42).offset(x: 4, y: -4)
                    }
                }
            Text(m.id == etat.moi ? "Moi" : m.n)
                .font(rond(11, .semibold))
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
        let gens = Array(etat.membres.prefix(8))
        let taille: CGFloat = gens.count <= 5 ? 48 : gens.count == 6 ? 44 : gens.count == 7 ? 40 : 36
        return VStack(alignment: .leading, spacing: 7) {
            entete(etat)
            HStack(alignment: .top, spacing: 2) {
                ForEach(gens) { m in personne(etat, m, taille: taille) }
            }
            .frame(maxHeight: .infinity)
            pied(etat)
        }
    }

    private func grand(_ etat: Etat) -> some View {
        let membres = Array(etat.membres.prefix(8))
        let rangees = stride(from: 0, to: membres.count, by: 4).map { Array(membres[$0..<min($0 + 4, membres.count)]) }
        return VStack(alignment: .leading, spacing: 9) {
            entete(etat)
            ForEach(rangees.indices, id: \.self) { i in
                HStack(alignment: .top, spacing: 2) {
                    ForEach(rangees[i]) { m in personne(etat, m, taille: 54) }
                    if rangees[i].count < 4 {
                        ForEach(0..<(4 - rangees[i].count), id: \.self) { _ in Color.clear.frame(maxWidth: .infinity, maxHeight: 1) }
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
            }
            .frame(maxHeight: .infinity, alignment: .bottom)
        }
    }

    /// Les n premières lignes ; s'il y en a plus, la dernière place dit combien il en reste.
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
                ForEach(Array(choses.prefix(choses.count > n ? n - 1 : n))) { c in chose(etat, c) }
                if choses.count > n {
                    VoirPlus(texte: "Voir les \(choses.count - n + 1) autres dans NIDOO", chemin: "organiser")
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
            if let p = etat.membre(c.p) {
                Pastille(m: p, taille: 20, humeur: false)
            }
            Art(c.k == "course" ? "picto-courses" : "picto-missions").frame(width: 18, height: 18)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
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
            .widgetURL(f == .accessoryCircular ? Partage.lien("maison") : nil)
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
                Text("Ton humeur").font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.85)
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
                Text(Mots.humeurs.first(where: { $0.cle == mienne })?.nom ?? "Humeur ?")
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
            VStack(alignment: .trailing, spacing: 0) {
                Spacer(minLength: 0)
                etiquette(seul ? "Ma position" : "Mes proches")
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomTrailing)
            .bandeau(e)
            .fond(f) { CarteTetes(carte: carte, gens: tous, moi: etat.moi, tete: 30) }
        case .systemMedium:
            HStack(spacing: 0) {
                Color.clear.frame(width: max(carte.taille.width - marge + 12, 0))
                VStack(alignment: .leading, spacing: 6) {
                    titre
                    ForEach(Array(autres.prefix(bouton ? 2 : 3))) { ligneCourte(etat, $0) }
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
                ForEach(Array(autres.prefix(bouton ? 3 : 4))) { ligne(etat, $0) }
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
    private func etiquette(_ texte: String) -> some View {
        HStack(spacing: 4) {
            Image(systemName: "location.fill").font(.system(size: 9, weight: .bold)).foregroundStyle(Color(hex: 0x2F7FD0))
            Text(texte).font(rond(11.5)).foregroundStyle(Theme.encre).lineLimit(1)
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

    private func lignesListe(_ etat: Etat, _ autres: [ProchePlace], _ n: Int) -> some View {
        let montres = Array(autres.prefix(n).enumerated())
        return VStack(alignment: .leading, spacing: 0) {
            ForEach(montres, id: \.element.id) { i, x in
                Group {
                    if f == .systemLarge { ligne(etat, x) } else { ligneCourte(etat, x) }
                }
                .ecartDessous(i == montres.count - 1, min: grand ? Esp.s : 6, max: grand ? Esp.l : Esp.m)
            }
        }
    }

    private var vide: some View {
        VStack(alignment: .leading, spacing: 6) {
            titre
            Spacer(minLength: 0)
            Text("Personne d’autre ne partage sa position pour l’instant.")
                .font(rond(12, .medium)).foregroundStyle(Theme.brume).lineLimit(4)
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
            Text(f == .systemSmall ? "Mes proches" : "Où sont mes proches\u{00A0}?")
                .font(Txt.titre(f)).foregroundStyle(Theme.encre).lineLimit(1).minimumScaleFactor(0.8)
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

    /// Les autres d'abord (du plus récent au plus ancien), moi à la fin ; jamais un partage pour un temps déjà fini.
    private func lignes(_ etat: Etat) -> [ProchePlace] {
        let tous = (etat.positions ?? []).filter { !$0.finie(e.date) }.compactMap { p in etat.membre(p.id).map { ProchePlace(m: $0, p: p) } }
        return tous.filter { $0.m.id != etat.moi } + tous.filter { $0.m.id == etat.moi }
    }

    /// « il y a 4 min », « il y a 4 min · jusqu’à 18 h 30 »
    private func quand(_ p: Etat.Position) -> String {
        let depuis = Temps.ilYA(p.q, maintenant: e.date)
        guard let j = p.j, let fin = Temps.date(j) else { return depuis }
        return "\(depuis) · jusqu’à \(Temps.heure(fin))"
    }

    /// Le grand : une tête, le nom, la batterie presque vide, depuis quand ; dessous, où.
    private func ligne(_ etat: Etat, _ x: ProchePlace) -> some View {
        HStack(spacing: 10) {
            Pastille(m: x.m, taille: 36, humeur: false)
            VStack(alignment: .leading, spacing: 1) {
                HStack(spacing: 4) {
                    Text(x.m.id == etat.moi ? "Moi" : x.m.n).font(rond(14)).foregroundStyle(Theme.encre).lineLimit(1)
                    if let b = x.p.b, b <= 20 {
                        Image(systemName: "battery.25percent").font(.system(size: 10, weight: .bold)).foregroundStyle(Theme.rouge)
                    }
                    Spacer(minLength: 2)
                    Text(quand(x.p)).font(rond(11, .medium)).foregroundStyle(Theme.brume).lineLimit(1).minimumScaleFactor(0.8)
                }
                Text(x.p.libelle).font(rond(12, .medium)).foregroundStyle(Theme.brume).lineLimit(1)
            }
        }
    }

    /// Le moyen et le petit : plus serré.
    private func ligneCourte(_ etat: Etat, _ x: ProchePlace) -> some View {
        HStack(spacing: 7) {
            Pastille(m: x.m, taille: f == .systemSmall ? 30 : 28, humeur: false)
            VStack(alignment: .leading, spacing: 0) {
                HStack(spacing: 3) {
                    Text(x.m.id == etat.moi ? "Moi" : x.m.n).font(rond(12.5)).foregroundStyle(Theme.encre).lineLimit(1)
                    if let b = x.p.b, b <= 20 {
                        Image(systemName: "battery.25percent").font(.system(size: 9, weight: .bold)).foregroundStyle(Theme.rouge)
                    }
                    if f != .systemSmall {
                        Spacer(minLength: 2)
                        Text(Temps.ilYA(x.p.q, maintenant: e.date)).font(rond(10, .medium)).foregroundStyle(Theme.brume).lineLimit(1)
                    }
                }
                Text(f == .systemSmall && !x.p.approx ? (x.p.v ?? x.p.libelle) : x.p.libelle)
                    .font(rond(11, .medium)).foregroundStyle(Theme.brume).lineLimit(1)
            }
        }
    }
}

/// Un proche et sa position.
struct ProchePlace: Identifiable {
    let m: Etat.Membre
    let p: Etat.Position
    var id: String { m.id }
}

/// L'instantané de Plans, et la tête de chacun là où il est (accrochée par sa pointe) : moi avec un liseré violet, une
/// position approximative avec son halo, une position de plus de 12 h un peu pâle ; deux têtes au même endroit côte à côte.
struct CarteTetes: View {
    let carte: CarteRendue
    let gens: [ProchePlace]
    let moi: String
    var tete: CGFloat = 30

    private struct Place: Identifiable {
        let x: ProchePlace
        let point: CGPoint
        var id: String { x.id }
    }

    private var places: [Place] {
        var faites: [Place] = []
        let tries = gens.sorted { (carte.points[$0.id]?.y ?? 0) < (carte.points[$1.id]?.y ?? 0) }
        for x in tries {
            guard var pt = carte.points[x.id] else { continue }
            while faites.contains(where: { abs($0.point.x - pt.x) < tete * 0.8 && abs($0.point.y - pt.y) < tete * 0.8 }) {
                pt.x += tete * 0.75
            }
            faites.append(Place(x: x, point: pt))
        }
        return faites
    }

    var body: some View {
        let lesPlaces = places
        ZStack(alignment: .topLeading) {
            Image(uiImage: carte.image)
                .resizable()
                .frame(width: carte.taille.width, height: carte.taille.height)
            ForEach(lesPlaces.filter { $0.x.p.approx }) { pl in
                Circle()
                    .fill(Color(hex: 0x5AA3E0, opacite: 0.14))
                    .overlay(Circle().strokeBorder(Color(hex: 0x5AA3E0, opacite: 0.4), lineWidth: 1))
                    .frame(width: diametreHalo, height: diametreHalo)
                    .position(pl.point)
            }
            ForEach(lesPlaces) { pl in
                RepereTete(m: pl.x.m, moi: pl.x.m.id == moi, pale: Self.ancienne(pl.x.p), taille: tete)
                    .position(x: pl.point.x, y: pl.point.y - (tete + 6) / 2)
            }
        }
        .frame(width: carte.taille.width, height: carte.taille.height, alignment: .topLeading)
        .clipped()
    }

    /// Le halo d'une position approximative : 1 km autour du point (ni trop petit, ni plus grand que la carte).
    private var diametreHalo: CGFloat {
        let metres = max(carte.metresParPoint, 0.1)
        let d = CGFloat(2000 / metres)
        let plafond = max(carte.taille.width, carte.taille.height) * 1.5
        return min(max(d, tete * 1.6), plafond)
    }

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

/// « Notre photo » (Elisa, 12 déc. : « pouvoir partager dans le widget ») : la dernière photo que la famille a mise sur
/// les widgets, en grand, avec qui l'a prise et quand. Toucher : le fil.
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

    private func photo(_ p: Etat.Photo, etat: Etat) -> some View {
        let qui = etat.membre(p.de)
        let texte = p.d ?? p.l
        return VStack(alignment: .leading, spacing: 0) {
            Spacer(minLength: 0)
            HStack(alignment: .center, spacing: 7) {
                Pastille(m: qui, taille: f == .systemSmall ? 24 : 30, humeur: false)
                VStack(alignment: .leading, spacing: 0) {
                    Text(p.de == etat.moi ? "Toi" : (qui?.n ?? "La famille"))
                        .font(rond(f == .systemSmall ? 12 : 13.5))
                        .lineLimit(1)
                    Text((f == .systemSmall ? nil : texte) ?? Temps.ilYA(p.q, maintenant: e.date))
                        .font(rond(f == .systemSmall ? 10 : 11, .medium))
                        .opacity(0.9)
                        .lineLimit(1)
                }
                .foregroundStyle(.white)
                Spacer(minLength: 0)
                if f != .systemSmall {
                    Text(Temps.ilYA(p.q, maintenant: e.date))
                        .font(rond(10.5, .semibold))
                        .foregroundStyle(.white.opacity(0.85))
                        .lineLimit(1)
                }
            }
            .shadow(color: .black.opacity(0.35), radius: 3, y: 1)
        }
        // les marges d'iOS sont coupées pour que la photo aille jusqu'au bord : les nôtres, pour le texte
        .padding(.horizontal, f == .systemSmall ? 11 : 14)
        .padding(.bottom, f == .systemSmall ? 10 : 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
        .fond(f) { image(p) }
    }

    /// La photo en fond, avec un voile en bas pour lire qui l'a prise.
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
            LinearGradient(colors: [.clear, .clear, .black.opacity(0.55)], startPoint: .top, endPoint: .bottom)
        }
    }
}
