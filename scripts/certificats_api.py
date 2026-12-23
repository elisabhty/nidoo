#!/usr/bin/env python3
"""Fait de la place parmi les certificats Apple avant un envoi TestFlight depuis GitHub (Elisa, 20 déc.).

Chaque envoi part d'un Mac neuf : Xcode y crée un certificat « Apple Development » (nommé « Created via API ») avec la
clé d'API, et le compte finit par atteindre sa limite de certificats ; la signature échoue alors. Ce script révoque les
certificats de développement créés par l'API, et eux seuls : ni les certificats de distribution, ni ceux créés depuis
Xcode sur un Mac. Révoquer un certificat de développement ne touche ni l'appli en ligne ni les versions TestFlight.

Il lit la clé d'API comme scripts/testflight.sh : ASC_KEY (le fichier AuthKey_….p8), ASC_ISSUER (l'Issuer ID).
Sans bibliothèque à installer : le jeton est signé avec openssl.
"""
import base64
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

API = "https://api.appstoreconnect.apple.com/v1"
TYPES_DEV = {"DEVELOPMENT", "IOS_DEVELOPMENT", "MAC_APP_DEVELOPMENT"}
MARQUE = "Created via API"


def b64(octets: bytes) -> str:
    return base64.urlsafe_b64encode(octets).rstrip(b"=").decode()


def der_vers_brut(der: bytes) -> bytes:
    """La signature ECDSA d'openssl (DER) en r||s de 32 octets chacun, comme le veut un jeton ES256."""
    assert der[0] == 0x30
    i = 2 if der[1] < 0x80 else 2 + (der[1] & 0x7F)
    parts = []
    for _ in range(2):
        assert der[i] == 0x02
        n = der[i + 1]
        v = der[i + 2 : i + 2 + n].lstrip(b"\x00")
        parts.append(v.rjust(32, b"\x00"))
        i += 2 + n
    return parts[0] + parts[1]


def jeton(cle: str, issuer: str) -> str:
    kid = os.path.basename(cle).removeprefix("AuthKey_").removesuffix(".p8")
    maintenant = int(time.time())
    entete = b64(json.dumps({"alg": "ES256", "kid": kid, "typ": "JWT"}).encode())
    corps = b64(json.dumps({"iss": issuer, "iat": maintenant, "exp": maintenant + 600, "aud": "appstoreconnect-v1"}).encode())
    a_signer = f"{entete}.{corps}".encode()
    der = subprocess.run(["openssl", "dgst", "-sha256", "-sign", cle], input=a_signer, capture_output=True, check=True).stdout
    return f"{entete}.{corps}.{b64(der_vers_brut(der))}"


def appel(methode: str, url: str, tok: str):
    req = urllib.request.Request(url, method=methode, headers={"Authorization": f"Bearer {tok}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        texte = r.read()
        return r.status, (json.loads(texte) if texte else None)


def identifiants(tok: str) -> None:
    """Ce qu'Apple connaît de Nidoo (lecture seule) : l'appli, ses extensions, et ce que chacune a le droit de faire. Quand la
    signature échoue, c'est la première chose à regarder."""
    try:
        _, page = appel("GET", f"{API}/bundleIds?limit=200&include=bundleIdCapabilities&limit[bundleIdCapabilities]=50", tok)
    except urllib.error.HTTPError as e:
        print(f"::warning::Impossible de lire les identifiants ({e.code}).")
        return
    droits = {x["id"]: x["attributes"].get("capabilityType") for x in page.get("included", []) if x.get("type") == "bundleIdCapabilities"}
    for b in page.get("data", []):
        nom = b["attributes"].get("identifier", "")
        if nom.startswith("com.getupworkspace.nidoo"):
            siens = [droits.get(d["id"]) for d in (b.get("relationships", {}).get("bundleIdCapabilities", {}).get("data") or [])]
            print(f"  identifiant : {nom} · {', '.join(sorted(x for x in siens if x)) or 'aucun droit particulier'}")


def main() -> int:
    cle = os.environ.get("ASC_KEY", "")
    issuer = os.environ.get("ASC_ISSUER", "")
    if not (cle and os.path.exists(cle) and issuer):
        print("Pas de clé d'API : on ne touche à aucun certificat.")
        return 0
    tok = jeton(cle, issuer)
    try:
        _, page = appel("GET", f"{API}/certificates?limit=200&fields[certificates]=name,displayName,certificateType,expirationDate", tok)
    except urllib.error.HTTPError as e:
        print(f"::warning::Impossible de lire les certificats ({e.code}) : on tente l'envoi quand même.")
        return 0
    certs = page.get("data", [])
    print(f"{len(certs)} certificat(s) sur le compte.")
    a_revoquer = []
    for c in certs:
        a = c.get("attributes", {})
        nom = f"{a.get('name') or ''} {a.get('displayName') or ''}"
        if a.get("certificateType") in TYPES_DEV and MARQUE in nom:
            a_revoquer.append((c["id"], a))
        else:
            print(f"  gardé : {a.get('certificateType')} · {(a.get('name') or a.get('displayName') or '?')}")
    revoques = 0
    for cid, a in a_revoquer:
        try:
            statut, _ = appel("DELETE", f"{API}/certificates/{cid}", tok)
            revoques += 1
            print(f"  révoqué : {a.get('certificateType')} · {a.get('name') or a.get('displayName')} (expirait le {(a.get('expirationDate') or '?')[:10]})")
        except urllib.error.HTTPError as e:
            print(f"::warning::Certificat {cid} non révoqué ({e.code}).")
    print(f"{revoques} certificat(s) de développement « {MARQUE} » révoqué(s).")
    identifiants(tok)
    return 0


if __name__ == "__main__":
    sys.exit(main())
