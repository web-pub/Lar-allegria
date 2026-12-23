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
if erreurs:
    print('\n'.join(sorted(set(erreurs))))
    sys.exit(1)
print('Contrôle du site : OK')
