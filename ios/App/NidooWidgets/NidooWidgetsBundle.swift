import ActivityKit
import SwiftUI
import WidgetKit

// Les widgets de NIDOO. Chacun lit l'état de la maison avec la clé widget (voir Donnees.swift)
// et ses boutons agissent sans ouvrir l'appli (voir Actions.swift).

@main
struct LotNidoo: WidgetBundle {
    var body: some Widget {
        Tendresse().body
        UrgencesWidget()
        Organisation().body
        Jeux().body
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
                .widgetURL(Partage.lien("agenda/\(c.attributes.id)"))
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    IleRdvIllustration(genre: c.attributes.genre).padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    RdvCompte(debut: c.state.debut, taille: 22, passe: c.isStale)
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
                RdvCompte(debut: c.state.debut, taille: 14, passe: c.isStale)
                    .foregroundStyle(Rdv.lilas)
            } minimal: {
                IleRdvIllustration(genre: c.attributes.genre, taille: 20)
            }
            .keylineTint(Rdv.lilas)
            .widgetURL(Partage.lien("agenda/\(c.attributes.id)"))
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
    }
}

struct Organisation: WidgetBundle {
    var body: some Widget {
        DatesWidget()
        AFaireWidget()
        SondageWidget()
        MurWidget()
    }
}

struct Jeux: WidgetBundle {
    var body: some Widget {
        MorpionWidget()
        Puissance4Widget()
        MemoryWidget()
        CompagnonWidget()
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
        .supportedFamilies([.systemSmall, .accessoryCircular])
    }
}

struct AttentionsWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooAttentions", intent: ChoixProche.self, provider: FournisseurProche()) { e in
            Selon { f in VueAttentions(e: e, f: f) }
        }
        .configurationDisplayName("Attentions")
        .description("La dernière attention reçue, et quatre gestes pour répondre.")
        .supportedFamilies([.systemMedium])
    }
}

struct FamilleWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooFamille", provider: Fournisseur()) { e in
            Selon { f in VueFamille(e: e, f: f) }
        }
        .configurationDisplayName("Ma famille")
        .description("Tout le monde et son humeur du jour. Touche un proche : « je pense à toi ».")
        .supportedFamilies([.systemMedium, .systemLarge])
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
        .supportedFamilies([.systemMedium])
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
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

struct SondageWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooSondage", provider: Fournisseur()) { e in
            Selon { f in VueSondage(e: e, f: f) }
        }
        .configurationDisplayName("Sondage")
        .description("Le sondage du moment : vote d’un toucher.")
        .supportedFamilies([.systemMedium])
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

struct MorpionWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooMorpion", intent: ChoixProche.self, provider: FournisseurProche()) { e in
            Selon { f in VueMorpion(e: e, f: f) }
        }
        .configurationDisplayName("Morpion")
        .description("Une partie contre un proche, chacun son tour, depuis l’écran d’accueil.")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

struct Puissance4Widget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooPuissance4", intent: ChoixProche.self, provider: FournisseurProche()) { e in
            Selon { f in VuePuissance4(e: e, f: f) }
        }
        .configurationDisplayName("Puissance 4")
        .description("Touche une colonne, le pion tombe. Contre un proche, chacun son tour.")
        .supportedFamilies([.systemLarge])
    }
}

struct MemoryWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooMemory", provider: FournisseurLocal()) { e in
            Selon { f in VueMemory(e: e, f: f) }
        }
        .configurationDisplayName("Memory des animaux")
        .description("Retrouve les paires. Un petit jeu pour toi, même sans réseau.")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

struct CompagnonWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "NidooCompagnon", provider: Fournisseur()) { e in
            Selon { f in VueCompagnon(e: e, f: f) }
        }
        .configurationDisplayName("Notre compagnon")
        .description("Une friandise pour le compagnon de la famille.")
        .supportedFamilies([.systemSmall])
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
