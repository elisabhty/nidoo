"""Ce que l'appli compilée dit à Siri : les phrases, leur langue, et les remarques d'Xcode. Écrit aussi en annotations (lisibles
sans télécharger le journal)."""
import json, os, re, sys

appli, journal = sys.argv[1:3]


def dire(titre, texte):
    print(f'::notice title={titre}::' + texte[:3500].replace('%', '%25').replace('\n', '%0A'))


d = json.load(open(os.path.join(appli, 'Metadata.appintents', 'extract.actionsdata')))
raccourcis = d.get('autoShortcuts') or []
dire('Siri raccourcis', '\n'.join(f"{r.get('actionIdentifier')} : " + ' | '.join(p.get('key', str(p)) if isinstance(p, dict) else str(p) for p in r.get('phraseTemplates', [])) for r in raccourcis) or json.dumps(d, ensure_ascii=False)[:3000])
fichiers = [os.path.relpath(os.path.join(r, f), appli) for r, _, fs in os.walk(appli) for f in fs if re.search(r'appintents|ssu|nlu|lproj', os.path.join(r, f), re.I)]
dire('Siri fichiers', '\n'.join(sorted(fichiers)[:60]))
lignes = {re.sub(r'\s+', ' ', x)[:260] for x in open(journal, errors='replace') if re.search(r'appshortcut|appintents|nltraining|SiriRaccourcis|IntentHandler|DitSiri|SiriListe', x, re.I) and re.search(r'warning|error|note:|locale|language|developmentRegion', x, re.I)}
dire('Siri journal', '\n'.join(sorted(lignes)[:40]) or 'rien à signaler')
if not raccourcis:
    print('::error::Siri ne connaît aucune phrase')
    sys.exit(1)
