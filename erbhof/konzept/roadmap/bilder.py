# Macht aus den Prüfbildern die Bilder für Seite und Dokument. Aufruf: python3 bilder.py <ordner jahr> <ordner vergleich>
# Bilder eines fertigen Schritts, Reihenfolge und Beschriftung aus daten.mjs: python3 bilder.py schritt <nr> <ordner>
import sys, os; from PIL import Image, ImageDraw, ImageFont
jahr, neu = sys.argv[1:3]; hier = os.path.dirname(os.path.abspath(__file__)); B = hier + '/bilder/'; P = hier + '/paare/'; L = Image.LANCZOS
def schrift(g):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, g)
    return ImageFont.load_default(g)
def marke(b, text, x, y, g):
    d = ImageDraw.Draw(b, 'RGBA'); f = schrift(g); l, o, r, u = d.textbbox((0, 0), text, font=f); d.rounded_rectangle((x, y, x + r - l + g * 1.1, y + u - o + g * .8), g * .7, fill=(26, 15, 22, 205)); d.text((x + g * .55 - l, y + g * .4 - o), text, font=f, fill='white')
if jahr == 'schritt':
    import subprocess, json; ordner = sys.argv[3]; L8 = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', f"import('{hier}/daten.mjs').then(m => console.log(JSON.stringify(m.SCHRITTE[{int(neu) - 1}].bilder)))"])); sp = 2; W, H = 900, 506; T = Image.new('RGB', (W * sp + 12 * (sp - 1), (H + 12) * -(-len(L8) // sp) - 12), 'white')
    for i, (f, x) in enumerate(L8):
        q = Image.open(f'{ordner}/{f}.png').convert('RGB'); q.resize((1280, 720), L).save(f'{B}s{neu}-{f}.webp', quality=82, method=6); q = q.resize((W, H), L); marke(q, x, 14, H - 54, 22); T.paste(q, (i % sp * (W + 12), i // sp * (H + 12)))
    T.save(f'{P}s{neu}.jpg', quality=86); sys.exit()
for id, n in (('abend', 'h2'), ('nacht', 'h3'), ('ritt', 'h5'), ('fluss', 'h6')):
    j = Image.open(f'{neu}/{n}.jpg').convert('RGB'); j.save(f'{B}{id}-jetzt.webp', quality=84, method=6); v = Image.open(f'{B}{id}-vorher.webp').convert('RGB'); T = Image.new('RGB', (1812, 506), 'white')
    for i, (q, t) in enumerate(((v, 'Vorher'), (j, 'Jetzt'))): q = q.resize((900, 506), L); marke(q, t, 14, 452, 22); T.paste(q, (i * 912, 0))
    T.save(f'{P}{id}.jpg', quality=88)
JZ = ('Frühling', 'Sommer', 'Herbst', 'Winter'); ZT = ('Morgen', 'Mittag', 'Abend', 'Nacht'); W, H = 960, 540; T = Image.new('RGB', (W * 4 + 36, H * 4 + 36), 'white')
for f in sorted(os.listdir(jahr)):
    a, jz, b, zt = f[:-4].split('-'); q = Image.open(f'{jahr}/{f}').convert('RGB'); q.save(f'{B}jahr-{jz}-{zt}.webp', quality=80, method=6); q = q.resize((W, H), L); a, b = int(a) - 1, int(b) - 1; marke(q, f'{JZ[a]}, {ZT[b]}', 16, H - 58, 26); T.paste(q, (b * (W + 12), a * (H + 12)))
T.save(f'{P}jahr.jpg', quality=86); T.resize((1800, round(1800 * T.height / T.width)), L).save(f'{P}jahr-klein.jpg', quality=86)
