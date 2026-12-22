// Projet : Larallegria — Version V01-065
// Données structurées (JSON-LD) générées à partir du contenu saisi par Lara :
// événements (Event) et articles du blog (BlogPosting). Google lit les pages
// après exécution du JavaScript. Tout passe par JSON.stringify : aucun
// texte saisi ne peut sortir du bloc (les "<" sont échappés).
const BASE = 'https://web-pub.github.io/Lar-allegria/';
const ORGANISATION = { '@id': BASE + '#organisation' };
const LIEU = {
  '@type': 'Place',
  name: "Lar'Allegria by Lara Rossoux",
  address: { '@type': 'PostalAddress', streetAddress: 'Rue Mahay 66', postalCode: '4460', addressLocality: 'Grâce-Hollogne', addressCountry: 'BE' }
};

function imageSure(url) {
  const u = String(url || '').trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(u)) return u;
  if (/^assets\/[\w\-./]+$/i.test(u) && !u.includes('..')) return BASE + u;
  return undefined;
}
function texteCourt(t, max) {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
function ajouterBloc(id, objet) {
  const ancien = document.getElementById(id);
  if (ancien) ancien.remove();
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = id;
  script.textContent = JSON.stringify(objet).replace(/</g, '\\u003c');
  document.head.appendChild(script);
}

export function donneesEvenements(evenements) {
  const liste = evenements.filter(e => /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && e.titre).map(e => {
    const debut = e.date + (/^\d{2}:\d{2}$/.test(e.heure || '') ? 'T' + e.heure + ':00+01:00' : '');
    const o = {
      '@type': 'Event',
      name: texteCourt(e.titre, 110),
      startDate: debut,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: LIEU,
      organizer: ORGANISATION,
      url: BASE + 'evenements.html'
    };
    if (e.description) o.description = texteCourt(e.description, 300);
    const img = imageSure(e.photoUrl);
    if (img) o.image = [img];
    return o;
  });
  if (liste.length) ajouterBloc('ld-evenements', { '@context': 'https://schema.org', '@graph': liste });
}

export function donneesBlog(articles) {
  const liste = articles.filter(a => a.titre).map(a => {
    const id = String(a.id || '').replace(/[^\w-]/g, '');
    const o = {
      '@type': 'BlogPosting',
      headline: texteCourt(a.titre, 110),
      url: BASE + 'blog.html#article-' + id,
      inLanguage: 'fr-BE',
      author: { '@type': 'Person', name: 'Lara Rossoux' },
      publisher: ORGANISATION
    };
    if (/^\d{4}-\d{2}-\d{2}$/.test(a.date || '')) o.datePublished = a.date;
    const resume = a.resume || a.contenu;
    if (resume) o.description = texteCourt(resume, 200);
    const img = imageSure(a.photoUrl);
    if (img) o.image = [img];
    return o;
  });
  if (liste.length) ajouterBloc('ld-blog', { '@context': 'https://schema.org', '@type': 'Blog', name: "Blog de Lar'Allegria", url: BASE + 'blog.html', publisher: ORGANISATION, blogPost: liste });
}
