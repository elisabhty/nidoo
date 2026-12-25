"""Les moments marqués « FILM nom secondes », coupés dans l'enregistrement de l'écran."""
import glob, os, re, subprocess
d = os.path.expanduser('~/essai'); os.chdir(d)
marques = [l.split(' ', 1) for l in open('marques.txt') if ' ' in l] if os.path.exists('marques.txt') else []
for mov in glob.glob('*.mov'):
    debut = float(open(mov[:-4] + '.debut.txt').read())
    for t, quoi in marques:
        m = re.match(r'FILM (\S+) (\d+)', quoi)
        if m:
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{max(0, float(t) - debut):.2f}', '-i', mov, '-t', m[2], '-r', '30', '-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'film-{m[1]}.mp4'])
    # l'horloge de l'enregistrement dérive sur un Mac virtuel : le film entier aussi, pour y retrouver le moment
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mov, '-vf', 'scale=804:-2', '-r', '30', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', 'tout.mp4'])
    if os.path.exists('tout.mp4') and os.path.getsize('tout.mp4') > 90e6: os.remove('tout.mp4')
    os.remove(mov)
