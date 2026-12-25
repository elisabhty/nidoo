"""Où sont les choses : le dépôt, les sources gardées avec lui, et un dossier de travail (planches, étapes) qui se jette."""
import os, sys
from pathlib import Path
ICI = Path(__file__).resolve().parent
DEPOT = str(ICI.parents[2]) + '/'
SOURCES = DEPOT + 'scripts/banc/sources/'
TRAVAIL = os.environ.get('DECOUPES', '/tmp/decoupes') + '/'
for _d in ('out', 'matte'): os.makedirs(TRAVAIL + _d, exist_ok=True)
for _p in (str(ICI.parent), str(ICI)):
    if _p not in sys.path: sys.path.insert(0, _p)
