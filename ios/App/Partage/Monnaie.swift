import Foundation

/// Un montant, écrit comme dans l'appli (src/lib/devise.ts, `prix`) : « 84,20 € », « £84.20 », « R$ 84,20 », « 12 500 F CFA ». Les montants
/// sont en centièmes, même pour une monnaie qui n'a pas de centimes. La table est celle de src/lib/devises.ts (tests/widgetsBudget.test.mjs).
enum Monnaie {
    static let fiches: [String: (signe: String, decimales: Int)] = [
        "EUR": ("€", 2), "GBP": ("£", 2), "USD": ("$", 2), "CAD": ("$", 2), "CHF": ("CHF", 2), "BRL": ("R$", 2),
        "MAD": ("DH", 2), "DZD": ("DA", 2), "TND": ("DT", 3), "XOF": ("F CFA", 0), "XAF": ("F CFA", 0), "XPF": ("F", 0),
        "KMF": ("FC", 0), "MGA": ("Ar", 0), "HTG": ("G", 2), "EGP": ("E£", 2), "LBP": ("LL", 0), "ILS": ("₪", 2),
        "TRY": ("₺", 2), "DKK": ("kr", 2), "SEK": ("kr", 2), "NOK": ("kr", 2), "PLN": ("zł", 2), "RON": ("lei", 2),
        "RUB": ("₽", 2), "CNY": ("¥", 2), "JPY": ("¥", 0), "INR": ("₹", 2), "VND": ("₫", 0), "AUD": ("$", 2),
        "NZD": ("$", 2), "ZAR": ("R", 2), "SGD": ("$", 2), "MXN": ("$", 2), "ARS": ("$", 2), "COP": ("$", 0),
        "CLP": ("$", 0), "PEN": ("S/", 2), "UYU": ("$", 2), "AOA": ("Kz", 2), "MZN": ("MT", 2), "CVE": ("Esc", 0),
        "CDF": ("FC", 0), "GNF": ("FG", 0), "CZK": ("Kč", 2), "HUF": ("Ft", 0), "UAH": ("₴", 2),
    ]

    /// `exact` : avec les centimes, s'il y en a ; sinon arrondi, « 412 € ».
    static func prix(_ c: Int, _ devise: String?, exact: Bool = false) -> String {
        let d = devise ?? "EUR", f = fiches[d] ?? (d, 2), l = Langue.code
        let n = chiffres(abs(c), exact && c % 100 != 0 ? f.decimales : 0, l)
        let moins = c < 0 && n.contains(where: { $0 != "0" && $0.isNumber }) ? "−" : ""
        let lettres = f.signe.last?.isLetter ?? false
        if l == "en", !lettres { return moins + f.signe + (f.signe.count > 1 ? "\u{00A0}" : "") + n }
        if l == "pt", d == "BRL" { return "\(moins)\(f.signe)\u{00A0}\(n)" }
        return "\(moins)\(n)\u{00A0}\(f.signe)"
    }

    /// Dans une tuile : « 250 000 F », pas « 250 000 F CFA ».
    static func court(_ c: Int, _ devise: String?, exact: Bool = false) -> String { prix(c, devise, exact: exact).replacingOccurrences(of: "F CFA", with: "F") }

    private static func chiffres(_ c: Int, _ decimales: Int, _ l: String) -> String {
        guard decimales > 0 else { return milliers((c + 50) / 100, l) }
        let reste = c % 100
        return milliers(c / 100, l) + (l == "en" ? "." : ",") + (reste < 10 ? "0" : "") + String(reste) + (decimales == 3 ? "0" : "")
    }

    private static func milliers(_ n: Int, _ l: String) -> String {
        var s = "", i = 0
        for x in String(n).reversed() {
            if i > 0, i % 3 == 0 { s.insert(contentsOf: l == "en" ? "," : "\u{202F}", at: s.startIndex) }
            s.insert(x, at: s.startIndex)
            i += 1
        }
        return s
    }
}
