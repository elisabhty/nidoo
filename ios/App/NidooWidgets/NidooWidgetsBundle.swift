import ActivityKit
import SwiftUI
import WidgetKit

// Les widgets de NIDOO. Chacun lit l'état de la maison avec la clé widget (voir Donnees.swift)
// et ses boutons agissent sans ouvrir l'appli (voir Actions.swift).
// (Les trois jeux, Morpion, Puissance 4 et Memory, sont partis le 17 déc., à la demande d'Elisa : moins de widgets dans
// la galerie ; les parties se jouent dans l'appli. « Le mur de la famille » est parti le 20 déc., à sa demande aussi :
// « Ma famille » en grand montre déjà la famille et ce qu'il reste à faire. « Notre potager » est parti le même soir,
// avec le potager de l'appli. « Où sont mes proches ? » et « Je suis en route » sont partis le 25 déc., avec la page.)

@main
struct LotNidoo: WidgetBundle {
    var body: some Widget {
        Tendresse().body
        UrgencesWidget()
        Organisation().body
        RendezVousDirect()
        GesteEnDirect()
        GardeEnDirect()
    }
}

struct Tendresse: WidgetBundle {
    var body: some Widget {
        MaisonWidget()
        GestesWidget()
        FamilleWidget()
        HumeurWidget()
        PhotoWidgetFamille()
        CompagnonWidget()
        NuitsWidget()
        DeuxWidget()
    }
}

struct Organisation: WidgetBundle {
    var body: some Widget {
        DatesWidget()
        AFaireWidget()
        BudgetWidget()
        BudgetMoisWidget()
        BudgetMochiWidget()
        BudgetNoterWidget()
        SondageWidget()
        RepasWidget()
    }
}

/// Repas de la semaine (Elisa, 20 déc.) : les menus des sept jours et les courses.
struct RepasWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooRepas", intent: ChoixMaison.self, provider: ParMaison(Fournisseur())) { e in
            Selon(e.chez) { f in VueRepas(e: e, f: f) }
        }
        .configurationDisplayName("Repas de la semaine")
        .description("Les menus des sept jours et ce qu’il reste à acheter. En grand, toute la semaine et les courses à cocher.")
        .supportedFamilies([.systemMedium, .systemLarge, .accessoryRectangular])
    }
}

struct MaisonWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooMaison", intent: ChoixMaison.self, provider: ParMaison(FournisseurMaison())) { e in
            Selon(e.chez) { f in VueMaison(e: e, f: f) }
        }
        .configurationDisplayName("Notre maison")
        .description("La maison de la famille et tout le monde devant, avec son humeur. Touche un proche : « je pense à toi ».")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}



struct FamilleWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooFamille", intent: ChoixMaison.self, provider: ParMaison(Fournisseur())) { e in
            Selon(e.chez) { f in VueFamille(e: e, f: f) }
        }
        .configurationDisplayName("Ma famille")
        .description("Tout le monde et son humeur du jour. Touche un proche : « je pense à toi ». En grand, ce qu’il reste à faire et à acheter.")
        .supportedFamilies([.systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}

struct HumeurWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooHumeur", intent: ChoixMaison.self, provider: ParMaison(Fournisseur())) { e in
            Selon(e.chez) { f in VueHumeur(e: e, f: f) }
        }
        .configurationDisplayName("Mon humeur")
        .description("Dis à ta famille comment tu te sens, d’un toucher.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}

struct DatesWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooDates", intent: ChoixMaison.self, provider: ParMaison(Fournisseur())) { e in
            Selon(e.chez) { f in VueDates(e: e, f: f) }
        }
        .configurationDisplayName("Prochaines dates")
        .description("Le compte à rebours avant l’anniversaire, le repas, les vacances…")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

struct AFaireWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooAFaire", intent: ChoixListe.self, provider: FournisseurListe()) { e in
            Selon(e.chez) { f in VueAFaire(e: e, f: f) }
        }
        .configurationDisplayName("À faire")
        .description("Les tâches ou les courses de la maison, à cocher sans ouvrir l’appli.")
        .supportedFamilies([.systemMedium, .accessoryRectangular])
    }
}

struct SondageWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooSondage", intent: ChoixMaison.self, provider: ParMaison(Fournisseur())) { e in
            Selon(e.chez) { f in VueSondage(e: e, f: f) }
        }
        .configurationDisplayName("Sondage")
        .description("Le sondage du moment : vote d’un toucher.")
        .supportedFamilies([.systemMedium, .systemLarge])
    }
}

struct CompagnonWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooCompagnon", intent: ChoixMaison.self, provider: ParMaison(FournisseurCompagnon())) { e in
            Selon(e.chez) { f in VueCompagnon(e: e, f: f) }
        }
        .configurationDisplayName("Notre compagnon")
        .description("Caresse-le, nourris-le, joue avec lui : il te répond.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular])
    }
}

/// « Photos et dessins » : un seul widget pour les photos du fil, le défi photo, et les photos et dessins qu'on m'envoie
/// (Elisa, 25 déc. : « fusionner les widgets avec les défis photos […] les photos spontanées et tout, les dessins »).
struct PhotoWidgetFamille: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooPhoto", intent: ChoixMaison.self, provider: ParMaison(FournisseurPhoto())) { e in
            Selon(e.chez) { f in VuePhoto(e: e, f: f) }
        }
        .configurationDisplayName("Photos et dessins")
        .description("Le défi du jour, les photos de la famille, et les dessins qu’on t’envoie, à feuilleter.")
        .supportedFamilies([.systemSmall, .systemLarge])
        .contentMarginsDisabled()
    }
}

/// « Câlins et bisous » (Elisa, 25 déc.) : le geste reçu, joué par les personnages de la famille, et le bouton pour le rendre.
struct GestesWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "NidooGestes", intent: ChoixMaison.self, provider: ParMaison(FournisseurGestes())) { e in
            Selon(e.chez) { f in VueGestes(e: e, f: f) }
        }
        .configurationDisplayName("Câlins et bisous")
        .description("Un câlin, un bisou, un petit mot : tes proches te le font pour de vrai. Rends-le d’un toucher, ou envoies-en un à qui tu veux.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular])
        .contentMarginsDisabled()
    }
}
