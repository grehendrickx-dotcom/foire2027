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
const STYLE = `
body.direct { height: 100vh; overflow: hidden; color: #fff; display: flex; flex-direction: column;
  background: radial-gradient(ellipse at 50% 0%, #2b3f86 0%, #121c45 45%, #070b1f 100%); }
.direct header { background: none; border: 0; padding: 2.5vh 3vw 0; display: flex; justify-content: space-between; align-items: center; text-align: left; }
.direct header h1 { font-size: clamp(1.1rem, 3.6vh, 2.6rem); }
.direct #sous { font-weight: 800; letter-spacing: 2px; text-transform: uppercase; font-size: 2vh; padding: 1vh 2vh;
  border: 1px solid rgba(255,255,255,.25); border-radius: 99px; white-space: nowrap; }
.direct #sous.live::before { content: '●'; color: #ff4d5e; margin-right: 8px; animation: clignote 1.2s infinite; }
.direct main { flex: 1; min-height: 0; max-width: none; width: 100%; margin: 0; padding: 0 3vw; }
#scene { height: 100%; display: flex; flex-direction: column; }
.stats { display: flex; justify-content: center; gap: 2vw; margin-top: 2vh; }
.stat { min-width: 22vw; text-align: center; padding: 1.2vh 2vw; border-radius: 2vh; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12); }
.stat b { display: block; font-size: 4.6vh; color: #ffd166; font-variant-numeric: tabular-nums; }
.stat span { font-size: 1.7vh; text-transform: uppercase; letter-spacing: 2px; opacity: .7; }
.arene { flex: 1; min-height: 0; display: flex; justify-content: center; align-items: flex-end; gap: 1.5vw; }
.colonne { width: 24vw; display: flex; flex-direction: column; align-items: center; text-align: center; }
.medaillon { position: relative; border-radius: 50%; padding: .7vh; background: var(--teinte); box-shadow: 0 0 5vh var(--halo); }
.medaillon .logo { width: 13vh; height: 13vh; border-radius: 50%; font-size: 4vh; background: #fff; }
.c1 .medaillon .logo { width: 17vh; height: 17vh; font-size: 5.5vh; }
.couronne { position: absolute; top: -5.5vh; left: 50%; transform: translateX(-50%); font-size: 5vh; animation: flotte 2.5s ease-in-out infinite; }
.nom { font-size: 3.2vh; font-weight: 800; margin: 1.2vh 0; line-height: 1.15; max-width: 100%; }
.bloc { width: 100%; border-radius: 2.5vh 2.5vh 0 0; background: linear-gradient(var(--teinte), var(--ombre)); color: #101736;
  display: flex; flex-direction: column; align-items: center; justify-content: center; transition: height .8s; position: relative; overflow: hidden; }
.bloc::after { content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 40%, rgba(255,255,255,.45) 50%, transparent 60%);
  transform: translateX(-100%); animation: reflet 5s infinite; }
.rang { font-size: 6.5vh; font-weight: 900; line-height: 1; }
.somme { font-size: 3.4vh; font-weight: 800; font-variant-numeric: tabular-nums; }
.bloc small { color: #101736; opacity: .7; font-size: 1.7vh; }
.c1 { --teinte: #ffd166; --ombre: #e59a1f; --halo: rgba(255,209,102,.65); } .c1 .bloc { height: 27vh; }
.c2 { --teinte: #e4eaf6; --ombre: #8e9cbc; --halo: rgba(200,215,255,.35); } .c2 .bloc { height: 21vh; }
.c3 { --teinte: #f4b183; --ombre: #b4673b; --halo: rgba(244,160,110,.35); } .c3 .bloc { height: 17vh; }
.nouveau { animation: entree .9s cubic-bezier(.2,1.6,.4,1); }
.bas { display: flex; align-items: center; gap: 2vw; border-top: 3px solid #ffd166; padding: 1.5vh 0; }
.ruban { flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; font-size: 2.4vh; }
.ruban div { display: inline-block; padding-left: 100%; animation: defile 60s linear infinite; }
.ruban span { margin-right: 4vw; } .ruban b { color: #ffd166; }
.qr { display: flex; align-items: center; gap: 1vw; font-weight: 800; font-size: 2.2vh; text-align: right; }
.qr-code { background: #fff; padding: .8vh; border-radius: 1vh; }
.qr-code img, .qr-code canvas { width: 13vh !important; height: 13vh !important; }
#commandes { position: fixed; top: 0; left: 50%; transform: translateX(-50%); padding: 6px; opacity: 0; transition: opacity .3s; z-index: 3; white-space: nowrap; }
#commandes:hover, #commandes:focus-within { opacity: 1; }
.confetti { position: fixed; top: -2vh; width: 1vh; height: 1.8vh; animation: tombe 3.5s linear forwards; pointer-events: none; }
@keyframes clignote { 50% { opacity: .2; } }
@keyframes flotte { 50% { margin-top: -1vh; } }
@keyframes reflet { 40%, 100% { transform: translateX(100%); } }
@keyframes entree { from { opacity: 0; transform: translateY(8vh) scale(.8); } }
@keyframes defile { to { transform: translateX(-100%); } }
@keyframes tombe { to { transform: translateY(105vh) rotate(720deg); } }
`;
let anciens = [], meneur = null;

function compter(element, fin, format) { // le chiffre grimpe au lieu de sauter
  const debut = element.valeur || 0, depart = performance.now();
  element.valeur = fin;
  const pas = maintenant => {
    if (element.valeur !== fin) return;
    const p = Math.min(1, (maintenant - depart) / 900);
    element.textContent = format(Math.round(debut + (fin - debut) * (1 - (1 - p) ** 3)));
    if (p < 1) requestAnimationFrame(pas);
  };
  element.textContent = format(debut);
  requestAnimationFrame(pas);
}

function confettis() {
  for (let i = 0; i < 90; i++) {
    const c = el('i', 'confetti');
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = ['#ffd166', '#ff4d5e', '#4cc9f0', '#80ed99', '#fff'][i % 5];
    c.style.animationDelay = Math.random() * 1.2 + 's';
    document.body.append(c);
    setTimeout(() => c.remove(), 5000);
  }
}

function construire() {
  const scene = el('div');
  scene.id = 'scene';
  scene.innerHTML = '<div class="stats"><div class="stat"><b id="angels">0</b><span>business angels</span></div>' +
    '<div class="stat"><b id="total">0 Ⓗ</b><span>HELMoney investis</span></div></div>' +
    '<div class="arene" id="arene"></div>' +
    '<div class="bas"><div class="ruban"><div id="ruban"></div></div>' +
    '<div class="qr">Scannez<br>et investissez !<div class="qr-code" id="qr"></div></div></div>';
  $('contenu').replaceChildren(scene);
  anciens = [];
  const script = el('script');
  script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  script.onload = () => new QRCode($('qr'), { text: location.href.split('#')[0], width: 256, height: 256 });
  document.head.append(script);
}

function dessiner(c) {
  const nouvelle = !$('scene');
  if (nouvelle) construire();
  const rangs = c.rangs.filter(r => stand(r.id));
  compter($('angels'), c.votants, n => n.toLocaleString('fr-BE'));
  compter($('total'), rangs.reduce((a, r) => a + r.total, 0), argent);

  [1, 0, 2].forEach(i => { // ordre à l'écran : 2e, 1er, 3e
    const r = rangs[i] && rangs[i].total ? rangs[i] : null;
    let col = $('col' + i);
    if (!col) {
      col = el('div');
      col.id = 'col' + i;
      $('arene').append(col);
    }
    const id = r ? r.id : '';
    if (col.equipe !== id) {
      col.equipe = id;
      col.className = 'colonne c' + (i + 1);
      const s = r && stand(id);
      const medaillon = el('div', 'medaillon');
      medaillon.append(s ? logo(s) : el('div', 'logo', '?'));
      if (!i) medaillon.append(el('span', 'couronne', '👑'));
      const bloc = el('div', 'bloc');
      bloc.append(el('div', 'rang', String(i + 1)), el('div', 'somme', ''), el('small', '', ''));
      col.replaceChildren(medaillon, el('div', 'nom', s ? s.nom : 'À qui la place ?'), bloc);
      void col.offsetWidth; // relance l'animation d'entrée
      col.classList.add('nouveau');
    }
    compter(col.querySelector('.somme'), r ? r.total : 0, argent);
    col.querySelector('small').textContent = r ? r.nb + (r.nb > 1 ? ' investisseurs' : ' investisseur') : 'En attente';
  });

  const suite = rangs.slice(3);
  const cle = JSON.stringify(suite);
  if (anciens !== cle) { // ne pas relancer le défilement inutilement
    anciens = cle;
    $('ruban').replaceChildren(...suite.map((r, i) => {
      const e = el('span', '', (i + 4) + '. ' + stand(r.id).nom + '  ');
      e.append(el('b', '', argent(r.total)));
      return e;
    }));
  }
  const premier = rangs[0]?.total ? rangs[0].id : null;
  if (!nouvelle && premier && premier !== meneur) confettis(); // nouveau leader
  meneur = premier;
}

function preparerEcran() {
  document.body.className = 'direct';
  document.head.append(el('style', '', STYLE));
  onSnapshot(etat, d => {
    const actif = d.data()?.ouvert === true;
    $('sous').textContent = actif ? 'En direct' : 'Vote fermé';
    $('sous').className = actif ? 'live' : '';
  });
  let arrets = [];
  const connexion = (texte = '') => {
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
  zone.append(bouton('btn clair', 'Plein écran', () => document.documentElement.requestFullscreen()), basculer, bouton('btn clair', 'Effacer les votes de test', async () => {
    if (prompt('Tapez EFFACER pour supprimer tous les votes') !== 'EFFACER') return;
    const liste = await getDocs(collection(base, 'votes'));
    await Promise.all(liste.docs.map(v => deleteDoc(v.ref)));
  }));
  document.body.append(zone);
}

if (ECRAN) preparerEcran(); else preparerVote();
addEventListener('hashchange', () => location.reload());
