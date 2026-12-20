import ActivityKit
import SwiftUI
import WidgetKit

// Les widgets de NIDOO. Chacun lit l'état de la maison avec la clé widget (voir Donnees.swift)
// et ses boutons agissent sans ouvrir l'appli (voir Actions.swift).
// (Les trois jeux, Morpion, Puissance 4 et Memory, sont partis le 17 déc., à la demande d'Elisa : moins de widgets dans
// la galerie. Les parties se jouent dans l'appli ; « Le mur de la famille » dit toujours quand c'est à toi.)

@main
struct LotNidoo: WidgetBundle {
    var body: some Widget {
        Tendresse().body
        UrgencesWidget()
        Organisation().body
        RendezVousDirect()
        if #available(iOS 18.0, *) {
            BisouControle()
            EnRouteControle()
        }
    }
}

/// L'activité en direct : le prochain rendez-vous sur l'écran verrouillé et dans l'île dynamique.
/// Toucher : la fiche de l'événement dans l'agenda.
struct RendezVousDirect: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RendezVous.self) { c in
            VueRdvVerrou(genre: c.attributes.genre, s: c.state, passe: c.isStale)
                .activityBackgroundTint(Rdv.nuit.opacity(0.92))
                .activitySystemActionForegroundColor(.white)
                .widgetURL(Rdv.lien(id: c.attributes.id, s: c.state, passe: c.isStale))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    IleRdvIllustration(genre: c.attributes.genre).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    RdvCompte(debut: c.state.debut, taille: 22, passe: c.isStale, apres: c.state.apres)
                        .foregroundStyle(Rdv.lilas)
                        .padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.center) {
                    Text(c.state.titre).font(rond(16)).foregroundStyle(.white).lineLimit(1)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    IleRdvBas(s: c.state).padding(.horizontal, 6).padding(.top, 2)
                }
            } compactLeading: {
                IleRdvIllustration(genre: c.attributes.genre, taille: 22)
            } compactTrailing: {
                RdvCompte(debut: c.state.debut, taille: 14, passe: c.isStale, apres: c.state.apres)
                    .foregroundStyle(Rdv.lilas)
            } minimal: {
                IleRdvIllustration(genre: c.attributes.genre, taille: 20)
            }
            .keylineTint(Rdv.lilas)
            .widgetURL(Rdv.lien(id: c.attributes.id, s: c.state, passe: c.isStale))
        }
    }
}

struct Tendresse: WidgetBundle {
    var body: some Widget {
        MaisonWidget()
        BisouWidget()
        AttentionsWidget()
        FamilleWidget()
        HumeurWidget()
        OuWidget()
        PhotoWidgetFamille()
        CompagnonWidget()
        PotagerWidget()
    }
}

struct Organisation: WidgetBundle {
    var body: some Widget {
        DatesWidget()
        AFaireWidget()
        SondageWidget()
        MurWidget()
        SerieWidget()
    }
}

/// « Notre série » : rien que pour l'écran verrouillé (Elisa, 20 déc.).
struct SerieWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooSerie", provider: Fournisseur()) { e in
            Selon { f in VueSerie(e: e, f: f) }
        }
        .configurationDisplayName("Notre série")
        .description("Tes jours de suite et les étoiles de la maison, sur l’écran verrouillé.")
        .supportedFamilies([.accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct MaisonWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooMaison", provider: Fournisseur()) { e in
            Selon { f in VueMaison(e: e, f: f) }
        }
        .configurationDisplayName("Notre maison")
        .description("La maison de la famille et tout le monde devant, avec son humeur. Touche un proche : « je pense à toi ».")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct BisouWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooBisou", intent: ChoixProche.self, provider: FournisseurProche()) { e in
            Selon { f in VueBisou(e: e, f: f) }
        }
        .configurationDisplayName("Bisou express")
        .description("Un bisou à ton proche préféré, d’un seul toucher. Marche aussi sur l’écran verrouillé.")
        .supportedFamilies([.systemSmall, .accessoryCircular, .accessoryRectangular])
    }
}

struct AttentionsWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooAttentions", intent: ChoixProche.self, provider: FournisseurProche()) { e in
            Selon { f in VueAttentions(e: e, f: f) }
        }
        .configurationDisplayName("Attentions")
        .description("La dernière attention reçue, et quatre gestes pour répondre.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct FamilleWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooFamille", provider: Fournisseur()) { e in
            Selon { f in VueFamille(e: e, f: f) }
        }
        .configurationDisplayName("Ma famille")
        .description("Tout le monde et son humeur du jour. Touche un proche : « je pense à toi ».")
        .supportedFamilies([.systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}

/// « Où sont mes proches ? » (avant : « Où est la famille », même widget pour ceux qui l'ont déjà posé).
struct OuWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooOuEst", provider: FournisseurOu()) { e in
            Selon { f in VueOu(e: e, f: f) }
        }
        .configurationDisplayName("Où sont mes proches ?")
        .description("Tes proches sur la carte, là où chacun a choisi de partager sa position. Et « Je suis en route » d’un toucher.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct HumeurWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooHumeur", provider: Fournisseur()) { e in
            Selon { f in VueHumeur(e: e, f: f) }
        }
        .configurationDisplayName("Mon humeur")
        .description("Dis à ta famille comment tu te sens, d’un toucher.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}

struct DatesWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooDates", provider: Fournisseur()) { e in
            Selon { f in VueDates(e: e, f: f) }
        }
        .configurationDisplayName("Prochaines dates")
        .description("Le compte à rebours avant l’anniversaire, le repas, les vacances…")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct AFaireWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooAFaire", intent: ChoixListe.self, provider: FournisseurListe()) { e in
            Selon { f in VueAFaire(e: e, f: f) }
        }
        .configurationDisplayName("À faire")
        .description("Les tâches ou les courses de la maison, à cocher sans ouvrir l’appli.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
    }
}

struct SondageWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooSondage", provider: Fournisseur()) { e in
            Selon { f in VueSondage(e: e, f: f) }
        }
        .configurationDisplayName("Sondage")
        .description("Le sondage du moment : vote d’un toucher.")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

struct MurWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooMur", provider: Fournisseur()) { e in
            Selon { f in VueMur(e: e, f: f) }
        }
        .configurationDisplayName("Le mur de la famille")
        .description("Toute la maison d’un coup d’œil : les proches, la dernière attention, la prochaine date, ce qu’il reste à faire.")
        .supportedFamilies([.systemLarge])
    }
}

struct CompagnonWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooCompagnon", provider: Fournisseur()) { e in
            Selon { f in VueCompagnon(e: e, f: f) }
        }
        .configurationDisplayName("Notre compagnon")
        .description("Une friandise pour le compagnon de la famille.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

/// « Notre potager » (Elisa, 18 déc. : « un widget plante comme celui du chien ») : les trois carrés, et le geste du jour.
struct PotagerWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooPotager", provider: Fournisseur()) { e in
            Selon { f in VuePotager(e: e, f: f) }
        }
        .configurationDisplayName("Notre potager")
        .description("Les trois carrés de la famille. Arrose d’un toucher, et récolte quand c’est mûr. Aussi sur l’écran verrouillé.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

/// « Notre photo » : la dernière photo que la famille a mise sur les widgets (depuis le défi photo ou une photo surprise).
struct PhotoWidgetFamille: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooPhoto", provider: FournisseurPhoto()) { e in
            Selon { f in VuePhoto(e: e, f: f) }
        }
        .configurationDisplayName("Notre photo")
        .description("La dernière photo que la famille a mise sur les widgets, depuis le défi photo ou une photo surprise.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
        .contentMarginsDisabled()
    }
}
