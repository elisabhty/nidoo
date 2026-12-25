# Les sons des nuits du bébé (public/sons/nuit/), à partir des prises ElevenLabs.
#
#   python3 scripts/sons_nuit.py <dossier des prises> <dossier de sortie>
#
# Une prise brute ne peut pas tourner une heure à côté d'un lit : certaines retombent au silence, d'autres font un bond de
# 10 dB, et les plus graves (un cœur, une voiture) sont inaudibles sur le haut-parleur d'un iPhone. Ici, chaque son :
#   • garde un niveau régulier (rien qui surprenne) et le même volume perçu que les autres (pondération A) ;
#   • perd ses aigus : le conduit auditif d'un bébé, plus petit, les renforce ;
#   • reste audible sur un téléphone quand il est grave (ses harmoniques, comme le fait un petit haut-parleur) ;
#   • boucle sans couture : le fichier déborde de MARGE secondes de chaque côté de la boucle, avec la même matière. Le
#     lecteur joue de MARGE à MARGE + durée : le petit décalage que le MP3 ajoute au début n'a plus d'effet.
import json, os, subprocess, sys
import numpy as np
from scipy import signal

SR = 44100
MARGE = 0.3
CIBLE_A = -27.0   # niveau moyen, pondéré A (dB sous le maximum) : volontairement bas
CRETE = -6.0
alea = np.random.default_rng(3)

def lire(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)

def filtre(x, genre, f, ordre=2):
    """Appliqué en rond : la boucle reste une boucle."""
    sos = signal.butter(ordre, f, genre, fs=SR, output='sos')
    n = min(len(x), 2 * SR)
    y = signal.sosfiltfilt(sos, np.concatenate([x[-n:], x, x[:n]]))
    return y[n:n + len(x)]

def niveau(x, duree):
    """Le niveau qui suit le son, lissé sur `duree` secondes (en rond)."""
    n = int(duree * SR)
    f = np.hanning(n + 2)[1:-1]; f /= f.sum()
    e = signal.fftconvolve(np.concatenate([x[-n:], x, x[:n]]) ** 2, f, 'same')[n:n + len(x)]
    return np.sqrt(np.maximum(e, 1e-12))

def egaliser(x, duree=1.0, force=1.0, gain_max=24.0):
    e = niveau(x, duree)
    g = (np.median(e) / e) ** force
    return x * np.clip(g, 10 ** (-gain_max / 20), 10 ** (gain_max / 20))

def matiere(x, morceaux, duree, grain=2.4):
    """Une matière sans fin, sans répétition audible : des grains pris au hasard dans les bons morceaux, posés en rond."""
    n = int(grain * SR); pas = n // 2
    total = int(round(duree * SR / pas)) * pas
    f = np.sin(np.pi * (np.arange(n) + 0.5) / n)
    prets = [egaliser(x[int(a * SR):int(b * SR)], 0.6) for a, b in morceaux]
    ref = np.sqrt(np.mean(prets[0] ** 2))
    prets = [p * ref / np.sqrt(np.mean(p ** 2)) for p in prets]
    y = np.zeros(total)
    poids = np.array([len(p) - n for p in prets], float); assert (poids > 0).all()
    avant = None
    for k in range(total // pas):
        while True:
            i = alea.choice(len(prets), p=poids / poids.sum()); d = int(alea.integers(0, len(prets[i]) - n))
            if avant is None or avant[0] != i or abs(avant[1] - d) > 0.25 * SR: break
        avant = (i, d)
        g = prets[i][d:d + n]
        g = g * ref / np.sqrt(np.mean(g ** 2))
        idx = (k * pas + np.arange(n)) % total
        y[idx] += g * f
    return y

def boucler(x, a, b, fondu=2.0):
    """De a à b secondes, la fin fondue dans le début (à puissance égale)."""
    n = int(fondu * SR)
    y = x[int(a * SR):int(b * SR)].copy()
    t = (np.arange(n) + 0.5) / n
    y[:n] = y[:n] * np.sin(np.pi / 2 * t) + y[-n:] * np.cos(np.pi / 2 * t)
    return y[:-n]

def teinter(x, cible, gain_max=36.0):
    """Donne au son la couleur voulue : cible(f) en dB, comparée au spectre lissé du son."""
    f, p = signal.welch(x, SR, nperseg=4096)
    lp = 10 * np.log10(p + 1e-20)
    lisse = np.array([np.mean(lp[(f >= q / 1.25) & (f <= q * 1.25 + 12)]) for q in np.maximum(f, 20)])
    g = np.array([cible(max(q, 20)) for q in f]) - lisse
    ref = np.median(g[(f > 80) & (f < 400)])
    g = np.clip(g - ref, -40, gain_max)
    F = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(np.fft.rfft(x) * 10 ** (np.interp(F, f, g) / 20), len(x))

def harmoniques(x, dose, coupe=260.0):
    """Les graves s'entendent aussi sur un petit haut-parleur : leurs harmoniques, au-dessus de `coupe` Hz."""
    n = x / (np.percentile(np.abs(x), 99.5) + 1e-9)
    h = filtre(np.tanh(2.6 * n + 0.5) - np.tanh(0.5), 'bandpass', [coupe * 0.7, 1100])
    return x + dose * h * np.sqrt(np.mean(x ** 2)) / np.sqrt(np.mean(h ** 2))

def pond_a(x):
    F = np.maximum(np.fft.rfftfreq(len(x), 1 / SR), 1.0); f2 = F ** 2
    a = (12194 ** 2 * f2 ** 2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2)) * 1.2589
    return np.fft.irfft(np.fft.rfft(x) * a, len(x))

def niveau_a(x):
    """Le niveau pondéré A, sans compter les silences entre deux phrases."""
    y = pond_a(x); n = SR // 8
    b = 10 * np.log10(np.array([np.mean(y[i:i + n] ** 2) for i in range(0, len(y) - n, n)]) + 1e-12)
    return 10 * np.log10(np.mean(10 ** (b[b > b.max() - 20] / 10)))

def limiter(x, plafond):
    """Aucune crête au-dessus du plafond : le volume baisse un peu avant, et remonte doucement."""
    n = int(0.02 * SR); c = 10 ** (plafond / 20)
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    m = maximum_filter1d(np.abs(x), 2 * n + 1, mode='wrap')
    g = uniform_filter1d(np.minimum(1, c / np.maximum(m, 1e-9)), 2 * n + 1, mode='wrap')
    return np.clip(x * g, -c, c)

def adoucir(x, plus=6.0, duree=0.09):
    """Les attaques (une lame de boîte à musique) arrivent moins sèches."""
    vite, lent = niveau(x, 0.012), niveau(x, 0.35)
    exces = 20 * np.log10(np.maximum(vite, 1e-7) / np.maximum(lent, 1e-7))
    g = -np.clip(exces - 1.5, 0, plus * 2) * 0.6
    n = int(duree * SR); f = np.hanning(n); f /= f.sum()
    g = signal.fftconvolve(np.concatenate([g[-n:], g, g[:n]]), f, 'same')[n:-n]
    return x * 10 ** (g / 20)

# ───── Les dix sons ─────

def cocon(x, _):
    # la prise retombait au silence pendant 10 s : on ne garde que ses souffles pleins, puis le rythme du sang (66 fois par
    # minute) et, dessous, une respiration lente
    y = matiere(x, [(0.0, 3.3), (6.9, 12.0), (19.0, 23.4)], 38.4)
    y = teinter(y, lambda f: -4.5 * np.log2(max(f, 180) / 180) - 9 * max(0, np.log2(f / 900)) - 12 * max(0, np.log2(90 / f)))
    t = np.arange(len(y)) / len(y); d = len(y) / SR
    y = filtre(y, 'lowpass', 1500, 4)
    battement = 0.5 - 0.5 * np.cos(2 * np.pi * ((t * round(d * 66 / 60)) % 1) ** 0.62)
    respire = 0.5 - 0.5 * np.cos(2 * np.pi * t * round(d * 13 / 60))
    return y * 10 ** ((-4.5 * (1 - battement) - 2.0 * (1 - respire)) / 20)

def coeur(x, prises):
    # la prise bat à 60 par minute ; chaque battement est remis à sa place exacte, et à la même force
    bas = filtre(x, 'bandpass', [35, 700])
    e = niveau(filtre(x, 'bandpass', [30, 400]), 0.06)
    pics, _ = signal.find_peaks(e, height=e.max() * 0.2, distance=int(0.18 * SR))
    lubs = [p for p, q in zip(pics, pics[1:]) if 0.18 < (q - p) / SR < 0.3 and p > 0.2 * SR and p + 0.8 * SR < len(x)]
    y = np.zeros(len(lubs) * SR)
    for k, p in enumerate(lubs):
        for debut, fin, force in ((-0.11, 0.125, 1.0), (0.125, 0.52, 0.8)):   # « poum », puis « ta »
            s = bas[p + int(debut * SR):p + int(fin * SR)].copy(); n = int(0.03 * SR)
            s[:n] *= np.linspace(0, 1, n); s[-n:] *= np.linspace(1, 0, n)
            s *= force / np.max(np.abs(s))
            y[(k * SR + int((0.2 + debut) * SR) + np.arange(len(s))) % len(y)] += s
    # moins de grave pur (que le téléphone ne sait pas jouer), plus de ce qu'on en entend, et un battement bien rond
    y = harmoniques(y, 0) * 0.4 + (harmoniques(y, 1.0, 200.0) - y)
    y = filtre(y, 'lowpass', 1000, 2); y /= np.percentile(np.abs(y), 99); y = filtre(np.tanh(1.3 * y), 'lowpass', 1100, 2)
    # jamais le silence complet entre deux battements : le souffle du cocon, très bas
    fond = boucler(matiere(prises('cocon'), [(0.0, 3.3), (6.9, 12.0), (19.0, 23.4)], len(y) / SR + 3.6), 0, len(y) / SR + 1, 1.0)
    fond = filtre(teinter(fond, lambda f: -5 * np.log2(max(f, 180) / 180) - 10 * max(0, np.log2(f / 800))), 'lowpass', 1200, 4)
    return y / np.sqrt(np.mean(y ** 2)) + 0.13 * fond / np.sqrt(np.mean(fond ** 2))

def chut(x, prises):
    # huit « chut », à intervalles réguliers et de même force, avec un voile très léger dessous (jamais le silence complet)
    morceaux = [(2.4, 4.4), (6.05, 8.0), (9.2, 10.9), (12.3, 14.3), (15.6, 17.1), (18.4, 20.1), (21.8, 24.0), (25.2, 27.8)]
    pas = 3.5; y = np.zeros(int(pas * len(morceaux) * SR))
    haut = filtre(x, 'highpass', 350)
    for k, (a, b) in enumerate(morceaux):
        s = haut[int(a * SR):int(b * SR)].copy()
        n, m = int(0.6 * SR), int(0.7 * SR)
        s[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2; s[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
        s /= np.percentile(niveau(np.pad(s, SR), 0.25), 97)
        y[(int((k * pas + 0.4) * SR) + np.arange(len(s))) % len(y)] += s
    y = filtre(y, 'lowpass', 4200, 1)
    voile = np.resize(nuage(prises('nuage'), prises), len(y) + 2 * SR)
    voile = boucler(voile, 0, len(voile) / SR, 2.0)[:len(y)]
    return y / np.sqrt(np.mean(y ** 2)) + 0.26 * voile / np.sqrt(np.mean(voile ** 2))

def nuage(x, _):
    y = egaliser(boucler(x, 0.2, 29.8), 1.5)
    return filtre(filtre(y, 'lowpass', 3200, 1), 'highpass', 90)

def pluie(x, _):
    y = egaliser(boucler(x, 0.2, 29.8), 1.0)
    return filtre(limiter(y / np.sqrt(np.mean(y ** 2)), 10.5), 'lowpass', 3800, 1)

def vagues(x, _):
    # les vagues de la prise n'avaient ni le même écart ni la même force (20 dB) : même eau, mais un va-et-vient régulier,
    # treize fois par minute, qui s'éclaire en montant et s'assombrit en se retirant
    eau = matiere(x, [(7.0, 8.6), (12.0, 13.5), (14.0, 15.6), (17.0, 18.6), (21.6, 23.2)], 32.2, grain=1.1)
    n = 7; t = np.arange(len(eau)) / len(eau) * n
    k = np.floor(t).astype(int) % n; ph = t % 1
    forces = np.array([1.0, 0.9, 1.05, 0.93, 1.02, 0.88, 0.97])
    monte = np.where(ph < 0.36, 0.5 - 0.5 * np.cos(np.pi * ph / 0.36), 0.5 + 0.5 * np.cos(np.pi * (ph - 0.36) / 0.64))
    # la force passe d'une vague à l'autre dans le creux : pas de marche
    v = monte * forces[k]
    sombre = filtre(eau, 'lowpass', 420, 1); clair = filtre(eau, 'lowpass', 3000, 1)
    y = sombre * 10 ** ((-7 * (1 - v)) / 20) * 1.5 + clair * 10 ** ((-15 * (1 - v)) / 20)
    return filtre(y, 'highpass', 90)

def voiture(x, _):
    # sans les à-coups ni les petits clics de la prise : seulement le passage où l'on roule
    y = filtre(matiere(filtre(x, 'lowpass', 1500, 4), [(10.6, 21.4)], 33.6), 'highpass', 55)
    y = teinter(y, lambda f: -4.5 * np.log2(max(f, 130) / 130) - 10 * max(0, np.log2(f / 700)) - 10 * max(0, np.log2(80 / f)), 24)
    t = np.arange(len(y)) / len(y)
    return y * 10 ** (0.8 * np.sin(2 * np.pi * 3 * t) / 20)

def souffle(x, _):
    y = egaliser(boucler(x, 0.2, 29.8), 1.0)
    # la petite note du moteur, moins présente
    f, p = signal.welch(y, SR, nperseg=8192); b = (f > 400) & (f < 1200); pic = f[b][np.argmax(p[b])]
    y = y - 0.55 * filtre(y, 'bandpass', [pic * 0.9, pic * 1.1], 1)
    return filtre(filtre(y, 'lowpass', 2600, 1), 'highpass', 110)

def chanson(x, a, b, entree=0.05):
    y = x[int(a * SR):int(b * SR)].copy(); n, m = int(entree * SR), int(1.5 * SR)
    y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m) ** 2
    return y

def fredonne(x, _):
    y = filtre(chanson(x, 0.75, 62.6, 0.6), 'highpass', 90)
    e = niveau(y, 0.4); ref = np.percentile(e, 80)
    y = y * np.clip((ref / np.maximum(e, ref * 0.2)) ** 0.45, 0.5, 2.0)
    # la voix est grave (280 Hz) : un peu de clarté pour le haut-parleur du téléphone
    y = y + 1.1 * filtre(y, 'bandpass', [600, 2600], 1)
    return filtre(y, 'lowpass', 4000, 1)

def boite(x, _):
    # un peu plus lente et plus grave (trois demi-tons), les lames plus rondes
    y = chanson(x, 0.75, 62.6); haut, bas = 100, 84
    y = signal.resample_poly(y, haut, bas)
    y = adoucir(adoucir(filtre(filtre(y, 'lowpass', 1900, 1), 'highpass', 150)))
    # les notes fortes et les notes faibles se rapprochent
    e = niveau(y, 0.5); ref = np.percentile(e, 70)
    return y * np.clip((ref / np.maximum(e, ref * 0.05)) ** 0.55, 0.3, 4.0)

SONS = dict(cocon=cocon, coeur=coeur, chut=chut, nuage=nuage, pluie=pluie, vagues=vagues, voiture=voiture, souffle=souffle, fredonne=fredonne, boite=boite)

if __name__ == '__main__':
    prises, sortie = sys.argv[1], sys.argv[2]; os.makedirs(sortie, exist_ok=True)
    brut = lambda nom: lire(os.path.join(prises, nom + '.mp3'))
    fiche = {}
    for nom, faire in SONS.items():
        y = faire(brut(nom), brut)
        for _ in range(3):
            y = limiter(y * 10 ** ((CIBLE_A - niveau_a(y)) / 20), CRETE)
        m = int(MARGE * SR)
        plein = np.concatenate([y[-m:], y, y[:m]])
        voix = nom in ('fredonne', 'boite')
        f = os.path.join(sortie, nom + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '80k' if voix else '64k', '-ar', '44100' if voix else '32000', '-map_metadata', '-1', f], input=plein.astype(np.float32).tobytes(), check=True)
        fiche[nom] = round(len(y) / SR, 4)
        print(f'{nom:9s} boucle {len(y)/SR:7.3f} s  {os.path.getsize(f)//1024:4d} Ko  niveau A {niveau_a(y):.1f}')
    print(json.dumps(fiche))
