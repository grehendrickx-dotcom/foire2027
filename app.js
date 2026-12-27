import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, collection, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './config.js';
import { EQUIPES } from './equipes.js';

const MONTANTS = [60000, 30000, 10000];
const application = initializeApp(firebaseConfig);
const auth = getAuth(application);
const base = getFirestore(application);
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' }); // permet une tablette partagée à l'accueil
const etat = doc(base, 'config', 'etat');
const ECRAN = location.hash === '#direct';
let ouvert = false;

const $ = id => document.getElementById(id);
const argent = n => n.toLocaleString('fr-BE') + ' Ⓗ';
const places = [null, null, null]; // 1er, 2e, 3e choix
const donnees = { stands: EQUIPES, montants: MONTANTS };
let vu = null;

function el(balise, classe, texte) {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (texte !== undefined) e.textContent = texte;
  return e;
}
function bouton(classe, texte, action) {
  const b = el('button', classe, texte);
  b.type = 'button';
  b.onclick = action;
  return b;
}
function logo(s) {
  const c = el('div', 'logo');
  if (s.logo) {
    const img = el('img');
    img.src = s.logo;
    img.alt = 'Logo ' + s.nom;
    c.append(img);
  } else c.textContent = s.nom.split(/\s+/).map(m => m[0]).join('').slice(0, 2).toUpperCase();
  return c;
}
const stand = id => donnees.stands.find(s => s.id === id);

// ----- Vote -----
function choisir(id) {
  const libre = places.indexOf(null);
  if (libre < 0) return;
  places[libre] = id;
  afficher();
}
function voirSurPlan(id) {
  vu = id;
  afficher();
  $('plan').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function afficher() {
  const plan = $('plan');
  plan.replaceChildren(el('span', 'entree', '▲ ENTRÉE'));
  donnees.stands.forEach(s => {
    const b = bouton(vu === s.id ? 'vu' : places.includes(s.id) ? 'choisi' : '', s.id, () => {
      vu = s.id;
      afficher();
      $('s' + s.id).scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    b.style.left = s.x + '%';
    b.style.top = s.y + '%';
    b.title = s.nom;
    plan.append(b);
  });
  $('stands').replaceChildren(...donnees.stands.map(s => {
    const rang = places.indexOf(s.id);
    const carte = el('div', 'stand' + (rang >= 0 ? ' choisi' : ''));
    carte.id = 's' + s.id;
    const info = el('div', 'info');
    const b = bouton('btn', rang >= 0 ? '✓ ' + argent(donnees.montants[rang]) + ' · retirer' : 'Investir', () => {
      if (rang >= 0) { places[rang] = null; afficher(); } else choisir(s.id);
    });
    b.disabled = rang < 0 && !places.includes(null);
    info.append(el('strong', '', 'Stand ' + s.id + ' · ' + s.nom), el('p', '', s.description),
      b, bouton('btn clair', '📍 Plan', () => voirSurPlan(s.id)));
    carte.append(logo(s), info);
    return carte;
  }));
  $('places').replaceChildren(...places.map((id, i) =>
    bouton('', argent(donnees.montants[i]) + ' : ' + (id ? stand(id).nom + ' ✕' : (i + 1) + (i ? 'e' : 'er') + ' choix'),
      () => { places[i] = null; afficher(); })));
  $('valider').disabled = places.includes(null);
}

// ----- Vote -----
const message = texte => $('message').textContent = texte;

function merci(titre, texte) {
  document.querySelector('footer')?.remove();
  $('contenu').replaceChildren(el('h2', '', titre), el('p', '', texte));
  scrollTo(0, 0);
}

async function valider() {
  $('valider').disabled = true;
  message('');
  try {
    const { user } = await signInWithPopup(auth, google);
    const bulletin = doc(base, 'votes', user.uid);
    if ((await getDoc(bulletin)).exists()) {
      merci('Vous avez déjà investi', 'Ce compte Google a déjà voté.');
    } else {
      await setDoc(bulletin, { choix: places, date: serverTimestamp() });
      merci('Merci, business angel ! 🎉', 'Votre investissement est enregistré.');
    }
    await signOut(auth);
  } catch (e) {
    console.error(e);
    message(e.code === 'permission-denied' ? 'Vote refusé : il est peut-être fermé.'
      : e.code === 'auth/popup-closed-by-user' ? 'Connexion annulée.'
      : 'Connexion impossible. Ouvrez cette page dans Chrome ou Safari, puis réessayez.');
    $('valider').disabled = places.includes(null);
  }
}

function preparerVote() {
  $('contenu').innerHTML = '<h2>Plan des stands</h2><div class="plan" id="plan"></div><h2>Les projets</h2><div id="stands"></div>';
  const pied = el('footer');
  pied.innerHTML = '<div><div class="places" id="places"></div><div id="message" role="alert"></div>' +
    '<button class="btn" id="valider" type="button">Se connecter avec Google et investir</button>' +
    '<small>Un seul vote par compte Google, définitif. Votre nom et votre adresse ne sont pas affichés.</small></div>';
  pied.hidden = true;
  document.body.append(pied);
  $('valider').onclick = valider;
  afficher();
  onSnapshot(etat, d => {
    ouvert = d.data()?.ouvert === true;
    if ($('valider')) pied.hidden = !ouvert;
    $('sous').textContent = ouvert ? 'Investissez vos 100 000 HELMoney (Ⓗ)' : 'Le vote est actuellement fermé.';
  });
}

// ----- Écran géant (réservé à l'organisateur) -----
function dessiner(c) {
  const rangs = c.rangs.filter(r => stand(r.id));
  const max = Math.max(1, ...rangs.map(r => r.total));
  $('sous').textContent = 'Les investissements en direct';
  const podium = el('div', 'podium');
  [1, 0, 2].forEach(i => {
    const r = rangs[i];
    if (!r || !r.total) return;
    const s = stand(r.id);
    const marche = el('div', 'marche r' + (i + 1));
    const socle = el('div', 'socle');
    socle.append(el('div', '', String(i + 1)), el('div', '', argent(r.total)), el('small', '', r.nb + ' investisseur(s)'));
    marche.append(logo(s), el('h2', '', s.nom), socle);
    podium.append(marche);
  });
  const total = rangs.reduce((a, r) => a + r.total, 0);
  $('contenu').replaceChildren(
    el('div', 'chiffres', c.votants + ' business angels · ' + argent(total) + ' investis'),
    c.votants ? podium : el('h2', '', 'En attente des premiers investisseurs…'),
    ...rangs.map(r => {
      const ligne = el('div', 'barre');
      const jauge = el('div');
      const i = el('i');
      i.style.width = (100 * r.total / max) + '%';
      jauge.append(i);
      ligne.append(el('span', '', stand(r.id).nom), jauge, el('span', '', argent(r.total)));
      return ligne;
    }));
}

function preparerEcran() {
  document.body.className = 'direct';
  let arrets = [];
  const connexion = (texte = '') => {
    $('sous').textContent = 'Écran de l’organisateur';
    $('contenu').replaceChildren(el('p', 'chiffres', texte),
      bouton('btn clair gros', 'Connexion organisateur', () => signInWithPopup(auth, google)
        .catch(e => connexion('Connexion impossible : ' + e.code))));
  };
  onAuthStateChanged(auth, user => {
    arrets.forEach(a => a());
    arrets = [];
    $('commandes')?.remove();
    if (!user) return connexion();
    arrets.push(onSnapshot(collection(base, 'votes'), liste => {
      const totaux = {};
      EQUIPES.forEach(s => totaux[s.id] = { id: s.id, total: 0, nb: 0 });
      liste.forEach(v => v.data().choix.forEach((id, k) => {
        if (totaux[id]) { totaux[id].total += MONTANTS[k]; totaux[id].nb++; }
      }));
      dessiner({ votants: liste.size,
        rangs: Object.values(totaux).sort((a, b) => b.total - a.total || b.nb - a.nb || a.id - b.id) });
      if (!$('commandes')) commandes();
    }, e => signOut(auth).then(() => connexion('Accès refusé à ' + user.email + ' (' + e.code + ')'))));
  });
}

function commandes() {
  const zone = el('div', 'chiffres');
  zone.id = 'commandes';
  const basculer = bouton('btn clair', '', () => setDoc(etat, { ouvert: !ouvert }));
  onSnapshot(etat, d => {
    ouvert = d.data()?.ouvert === true;
    basculer.textContent = ouvert ? 'Fermer le vote' : 'Ouvrir le vote';
  });
  zone.append(basculer, bouton('btn clair', 'Effacer les votes de test', async () => {
    if (prompt('Tapez EFFACER pour supprimer tous les votes') !== 'EFFACER') return;
    const liste = await getDocs(collection(base, 'votes'));
    await Promise.all(liste.docs.map(v => deleteDoc(v.ref)));
  }));
  document.body.append(zone);
}

if (ECRAN) preparerEcran(); else preparerVote();
addEventListener('hashchange', () => location.reload());
