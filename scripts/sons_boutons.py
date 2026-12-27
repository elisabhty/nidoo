# Les sons des boutons (public/sons/boutons/), à partir des prises ElevenLabs (flow « NIDOO : les sons des boutons »).
#
#   python3 scripts/sons_boutons.py <dossier des prises> [dossier de sortie]
#
# (Elisa, 27 déc. : « bof le son, tu peux pas utiliser ElevenLabs ? » : la première version était calculée par le téléphone.)
# Une prise brute ne part pas au moment du toucher, et chacune a sa hauteur et son volume. Ici, chaque son :
#   • commence au ras de l'attaque : le son part avec le doigt ;
#   • est accordé avec les autres : le bouton violet dit fa, do, fa ; « réussi » lui répond ré, fa, si bémol (l'un appelle
#     l'autre) ; la note des onglets est un la. Un peu plus aigu que la prise : un petit haut-parleur ne rend rien sous 400 Hz ;
#   • a le volume perçu voulu (pondération A, sur ses 50 ms les plus fortes) : le violet s'entend, un bouton simple à peine.
import os, subprocess, sys
import numpy as np
from scipy import signal

SR = 44100
# nom : (prise, début, fin, hauteur, volume perçu en dB, fondu de fin en s). Début et fin : en secondes dans la prise.
SONS = {
    'violet':  ('violet2', 0.0,   0.72, 1.331,  -16.0, 0.16),
    'reussi':  ('reussi2', 0.0,   1.45, 1.776,  -16.5, 0.35),
    'note':    ('note2',   0.0,   0.75, 1.0,    -22.0, 0.25),
    'bouton':  ('bouton',  0.0,   0.13, 1.62,   -24.0, 0.04),
    'choisi':  ('choisi',  0.0,   0.16, 1.08,   -21.0, 0.05),
    'pris':    ('pris',    0.0,   0.24, 1.04,   -18.5, 0.06),
    'refus':   ('refus',   0.0,   0.62, 1.70,   -21.0, 0.14),
    'declic':  ('declic',  0.0,   0.33, 1.0,    -17.0, 0.05),
}

def lire(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)

def ponderation_a():
    f1, f2, f3, f4 = 20.598997, 107.65265, 737.86223, 12194.217
    n = [(2 * np.pi * f4) ** 2 * 10 ** (1.9997 / 20), 0, 0, 0, 0]
    d = np.polymul([1, 4 * np.pi * f4, (2 * np.pi * f4) ** 2], [1, 4 * np.pi * f1, (2 * np.pi * f1) ** 2])
    d = np.polymul(np.polymul(d, [1, 2 * np.pi * f3]), [1, 2 * np.pi * f2])
    return signal.bilinear(n, d, SR)
B, A = ponderation_a()

def force(x):
    """Le volume perçu des 50 ms les plus fortes, en dB."""
    y = signal.lfilter(B, A, np.concatenate([x, np.zeros(2205)]))
    return 20 * np.log10(max(np.sqrt(np.mean(y[i:i + 2205] ** 2)) for i in range(0, len(y) - 2205, 220)) + 1e-9)

def faire(prise, debut, fin, hauteur, cible, fondu):
    x = lire(prise)[int(debut * SR):]
    env = np.sqrt(np.convolve(x ** 2, np.ones(64) / 64, 'same'))
    # l'attaque : 2 ms avant que ça dépasse 8 % du plus fort
    a = max(0, int(np.argmax(env > env.max() * 0.08)) - int(0.002 * SR))
    x = x[a:int(fin * SR)]
    x = signal.sosfiltfilt(signal.butter(2, 110, 'high', fs=SR, output='sos'), np.concatenate([np.zeros(400), x]))[400:]
    n = int(len(x) / hauteur)
    x = signal.resample_poly(x, int(round(SR / hauteur)), SR) if hauteur != 1 else x
    x[:44] *= np.linspace(0, 1, 44)
    k = min(len(x), int(fondu * SR)); x[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2
    x *= 10 ** ((cible - force(x)) / 20)
    c = np.abs(x).max()
    # une attaque trop pointue s'arrondit, le volume ne bouge pas
    if c > 0.8:
        x = 0.8 * np.tanh(x / 0.8 * 1.05); x *= 10 ** ((cible - force(x)) / 20)
    return x, a

if __name__ == '__main__':
    entree = sys.argv[1]
    sortie = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'sons', 'boutons')
    os.makedirs(sortie, exist_ok=True)
    for nom, (prise, *r) in SONS.items():
        x, a = faire(os.path.join(entree, prise + '.mp3'), *r)
        f = os.path.join(sortie, nom + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', '-map_metadata', '-1', '-id3v2_version', '0', f], input=x.astype(np.float32).tobytes(), check=True)
        print(f'{nom:8s} {len(x) / SR:.2f} s  coupé {a / SR * 1000:3.0f} ms  volume {force(x):.1f} dB  crête {np.abs(x).max():.2f}  {os.path.getsize(f) / 1024:.1f} Ko')
