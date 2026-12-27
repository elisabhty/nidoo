#!/usr/bin/env python3
"""Où en sont les derniers envois chez Apple (Elisa, 23 déc. : « je n'ai pas la mise à jour »). Lecture seule : l'état de
traitement de chaque build, et s'il est ouvert aux testeurs. Le journal est public : ni nom ni adresse de testeur ici."""
import os
import sys
import urllib.error
from collections import Counter

from certificats_api import API, appel, jeton


def main() -> int:
    tok = jeton(os.environ["ASC_KEY"], os.environ["ASC_ISSUER"])
    _, apps = appel("GET", f"{API}/apps?filter[bundleId]=com.getupworkspace.nidoo&fields[apps]=bundleId", tok)
    app = apps["data"][0]["id"]
    _, p = appel("GET", f"{API}/builds?filter[app]={app}&sort=-uploadedDate&limit=6&include=buildBetaDetail,preReleaseVersion", tok)
    autres = {(x["type"], x["id"]): x["attributes"] for x in p.get("included", [])}
    for b in p["data"]:
        a, r = b["attributes"], b["relationships"]
        d = autres.get(("buildBetaDetails", ((r.get("buildBetaDetail") or {}).get("data") or {}).get("id")), {})
        v = autres.get(("preReleaseVersions", ((r.get("preReleaseVersion") or {}).get("data") or {}).get("id")), {})
        print(f"::notice title=build {a['version']}::version {v.get('version')} · envoyé {a['uploadedDate']} · traitement {a['processingState']} · "
              f"interne {d.get('internalBuildState')} · externe {d.get('externalBuildState')} · chiffrement {a.get('usesNonExemptEncryption')} · expiré {a.get('expired')} · iOS {a.get('minOsVersion')}")
    try:
        _, u = appel("GET", f"{API}/apps/{app}/buildUploads?limit=6&sort=-uploadedDate", tok)
        for x in u.get("data", []):
            a = x["attributes"]
            etat = a.get("state") or {}
            dit = [f"{k} : " + " ; ".join(f"{m.get('code')} {m.get('description')}" for m in etat.get(k) or []) for k in ("errors", "warnings", "infos") if etat.get(k)]
            # GitHub coupe une notice à 4 096 caractères : le compte par code d'abord, puis tout, une remarque par ligne (27 déc.)
            codes = Counter(f"{k} {m.get('code')}" for k in ("errors", "warnings", "infos") for m in etat.get(k) or [])
            print(f"::notice title=envoi {a.get('cfBundleVersion')}::{a.get('cfBundleVersion')} {etat.get('state')} · {' · '.join(f'{c} × {n}' for c, n in sorted(codes.items())) or 'aucune remarque'}")
            for d in dit:
                print("   " + d.replace(" ; ", "\n   "))
    except urllib.error.HTTPError as e:
        print(f"::notice title=envois::non lisibles ({e.code})")
    _, g = appel("GET", f"{API}/apps/{app}/betaGroups?fields[betaGroups]=isInternalGroup,hasAccessToAllBuilds", tok)
    for x in g["data"]:
        a = x["attributes"]
        print(f"::notice title=groupe::interne {a.get('isInternalGroup')} · reçoit tous les builds {a.get('hasAccessToAllBuilds')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
