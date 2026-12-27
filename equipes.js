// Une ligne par équipe. logo : par ex. 'logo-1.png' (fichier à côté de index.html). x et y : position sur le plan, en %.
export const EQUIPES = Array.from({ length: 20 }, (_, i) => ({
  id: String(i + 1),
  nom: 'Équipe ' + (i + 1),
  description: 'Description à venir',
  logo: '',
  x: 10 + (i % 5) * 20,
  y: 15 + Math.floor(i / 5) * 22
}));
