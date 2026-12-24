# Lar'Allegria — contrôle « en dur » lancé par GitHub Actions à chaque publication.
import glob, os, re, sys
erreurs = []
# Logo HL d'Hélène (lien vers hexelya.web.app) obligatoire sur toutes les pages publiques — règle « en dur ».
PAGES_PRIVEES = {'admin.html', 'super.html', 'membre.html', 'espace-membre.html', 'corps-mail-invitation.html'}
for p in sorted(glob.glob('*.html') + glob.glob('blog/*.html')):
    nom = os.path.basename(p)
    if nom in PAGES_PRIVEES or nom.startswith('google'):
        continue
    s = open(p, encoding='utf-8').read()
    if not re.search(r'<a href="https://hexelya\.web\.app/index\.html"[^>]*>\s*<img[^>]*(badge-hl|badge-helene)', s):
        erreurs.append(f'{p} : logo HL (lien Hexelya) absent de cette page publique')
# Sitemap pour Google : XML valide, adresses absolues en https, chaque page citée existe.
import xml.dom.minidom
try:
    sm = open('sitemap.xml', encoding='utf-8').read()
    xml.dom.minidom.parseString(sm)
    BASE = 'https://web-pub.github.io/Lar-allegria/'
    for loc in re.findall(r'<loc>([^<]+)</loc>', sm):
        if not loc.startswith(BASE):
            erreurs.append(f'sitemap.xml : adresse hors du site ({loc})')
            continue
        chemin = loc[len(BASE):] or 'index.html'
        if not os.path.exists(chemin):
            erreurs.append(f'sitemap.xml : page absente du dépôt ({chemin})')
except Exception as e:
    erreurs.append(f'sitemap.xml : XML invalide ({e})')
if erreurs:
    print('\n'.join(sorted(set(erreurs))))
    sys.exit(1)
print('Contrôle du site : OK')
