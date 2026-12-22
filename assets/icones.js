// Projet : Lar-allegria — V01-064
// Icônes dessinées (remplacent les émojis). Trait de la couleur du texte.
// Généré depuis outils/icones.py : ne pas modifier à la main.
const DESSINS = {
 "cheval": "<path d=\"M15.5 3l1 2.8c2.4 1 3.8 3.4 3.8 6.4V21h-7.2c0-2.6-1-4-3-4.8l-3.6 1.1c-1.4.4-2.8-.6-2.8-2.1 0-.6.3-1.2.8-1.6L9.4 9c1-2.1 2.9-3.6 5-4.2z\"/><path d=\"M15 5.5c-1.2 2-1.5 4-1 6\"/><circle cx=\"12.3\" cy=\"9.6\" r=\".7\" fill=\"currentColor\"/>",
 "calendrier": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/>",
 "reservation": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M3 10h18M8 3v4M16 3v4M9 15l2 2 4-4\"/>",
 "membres": "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5\"/><path d=\"M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.2 2.5 3.5 5.2\"/>",
 "profil": "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c.7-4 3.8-6.5 8-6.5s7.3 2.5 8 6.5\"/>",
 "balai": "<path d=\"M14 3l-4 9M7 12h8l2 9H5l2-9zM9.5 16v5M12.5 16v5\"/>",
 "activite": "<path d=\"M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4l-5.2 2.7 1-5.8L3.5 9.2l5.9-.8z\"/>",
 "evenement": "<path d=\"M4 21V4M4 4h12l-2 4 2 4H4\"/>",
 "blog": "<path d=\"M4 4h12l4 4v12H4z\"/><path d=\"M8 10h8M8 14h8M8 18h5\"/>",
 "boutique": "<path d=\"M5 8h14l-1 13H6L5 8z\"/><path d=\"M9 10V6a3 3 0 0 1 6 0v4\"/>",
 "stock": "<path d=\"M3 8l9-5 9 5v9l-9 5-9-5z\"/><path d=\"M3 8l9 5 9-5M12 13v9\"/>",
 "benevole": "<path d=\"M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z\"/>",
 "message": "<path d=\"M4 5h16v11H9l-5 4z\"/>",
 "euro": "<path d=\"M17 6.5A6.5 6.5 0 1 0 17 17.5\"/><path d=\"M4 10h9M4 14h9\"/>",
 "reglages": "<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1\"/>",
 "recherche": "<circle cx=\"11\" cy=\"11\" r=\"6.5\"/><path d=\"M16 16l5 5\"/>",
 "crayon": "<path d=\"M4 20l1-4L16 5l3 3L8 19z\"/><path d=\"M14 7l3 3\"/>",
 "caisse": "<rect x=\"3\" y=\"7\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M3 11h18M7 4h10v3\"/><circle cx=\"16.5\" cy=\"15.5\" r=\"1.2\"/>",
 "livre": "<path d=\"M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z\"/><path d=\"M5 17a3 3 0 0 1 3-3h11\"/>",
 "ok": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8 12.5l2.5 2.5L16 9.5\"/>",
 "coche": "<path d=\"M5 12.5l4.5 4.5L19 7.5\"/>",
 "outils": "<path d=\"M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z\"/>",
 "cle": "<circle cx=\"8\" cy=\"15\" r=\"4\"/><path d=\"M11 12l9-9M17 6l3 3M15 8l2 2\"/>",
 "oeil": "<path d=\"M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
 "oeil-barre": "<path d=\"M3 3l18 18\"/><path d=\"M10.6 5.2A10 10 0 0 1 12 5c6.4 0 10 7 10 7a15 15 0 0 1-3.2 3.9M6.6 6.6C3.8 8.3 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1.1\"/><path d=\"M9.9 9.9a3 3 0 0 0 4.2 4.2\"/>",
 "document": "<path d=\"M6 3h9l4 4v14H6z\"/><path d=\"M15 3v4h4M9 12h6M9 16h6\"/>",
 "alerte": "<path d=\"M12 3l10 18H2z\"/><path d=\"M12 10v5M12 18v.01\"/>",
 "interdit": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M5.6 5.6l12.8 12.8\"/>",
 "fermer": "<path d=\"M6 6l12 12M18 6L6 18\"/>",
 "cadeau": "<rect x=\"3\" y=\"9\" width=\"18\" height=\"4\"/><path d=\"M5 13v8h14v-8M12 9v12M12 9c-1-3-5-4-5-1.5S10 9 12 9zM12 9c1-3 5-4 5-1.5S14 9 12 9z\"/>",
 "sante": "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3\"/><path d=\"M12 8v8M8 12h8\"/>",
 "diplome": "<path d=\"M2 9l10-5 10 5-10 5z\"/><path d=\"M6 11v5c2 2 10 2 12 0v-5M22 9v5\"/>",
 "cadenas": "<rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"/>",
 "sablier": "<path d=\"M7 3h10M7 21h10M8 3c0 4.5 8 5 8 9s-8 4.5-8 9M16 3c0 4.5-8 5-8 9s8 4.5 8 9\"/>",
 "croix": "<path d=\"M12 3v18M7 8h10\"/>",
 "soleil": "<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/>",
 "nuage": "<path d=\"M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 0 9z\"/>",
 "eclaircie": "<path d=\"M8 4v1.5M3.5 8H5M4.6 4.6l1 1M11.4 4.6l-1 1\"/><path d=\"M5.5 10.5a3 3 0 1 1 5-2.5\"/><path d=\"M9 20a3.5 3.5 0 0 1-.4-7 5 5 0 0 1 9.6-1 4 4 0 0 1-.2 8z\"/>",
 "brouillard": "<path d=\"M4 9h16M3 13h18M5 17h14\"/>",
 "pluie": "<path d=\"M7 15a4 4 0 0 1-.5-8A6 6 0 0 1 18 6a4.5 4.5 0 0 1 0 9z\"/><path d=\"M8 18l-1 3M12 18l-1 3M16 18l-1 3\"/>",
 "neige": "<path d=\"M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9\"/>",
 "orage": "<path d=\"M7 14a4 4 0 0 1-.5-8A6 6 0 0 1 18 5a4.5 4.5 0 0 1 0 9\"/><path d=\"M13 12l-3 5h4l-3 5\"/>",
 "thermometre": "<path d=\"M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z\"/>",
 "tarif": "<path d=\"M3 12V4h8l10 10-8 8z\"/><circle cx=\"7.5\" cy=\"8.5\" r=\"1.3\"/>",
 "historique": "<path d=\"M3 12a9 9 0 1 0 3-6.7L3 8\"/><path d=\"M3 3v5h5M12 7v5l3 2\"/>",
 "accueil": "<path d=\"M3 11l9-8 9 8\"/><path d=\"M5 10v10h14V10\"/>",
 "carte": "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M3 10h18M7 15h4\"/>"
};

export function icone(nom, taille = 18) {
  const d = DESSINS[nom];
  if (!d) return "";
  return `<svg class="ic" width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
}
