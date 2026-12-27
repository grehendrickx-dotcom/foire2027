import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFirestore, doc, collection, getDoc, getDocs, setDoc, deleteDoc, onSnapshot, serverTimestamp }
  from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
import { firebaseConfig } from './config.js';
import { EQUIPES } from './equipes.js';

const MONTANTS = [50000, 30000, 20000];
const application = initializeApp(firebaseConfig);
const auth = getAuth(application);
const base = getFirestore(application);
const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' }); // permet une tablette partagée à l'accueil
const etat = doc(base, 'config', 'etat');
const ECRAN = location.hash === '#direct';
let ouvert = false;

const $ = id => document.getElementById(id);
const PEPITE = '\uE000'; // symbole de la pépite : P à double barre encerclé
const police = document.createElement('style');
police.textContent = `@font-face { font-family: Pepite; src: url(data:font/ttf;base64,AAEAAAAKAIAAAwAgT1MvMiVENNoAAAEoAAAAYGNtYXAADOBTAAABkAAAADRnbHlmh/6UUAAAAcwAAAreaGVhZDGEqMIAAACsAAAANmhoZWEHRgMZAAAA5AAAACRobXR4BbQAHgAAAYgAAAAIbG9jYQVvAAAAAAHEAAAABm1heHAABwUnAAABCAAAACBuYW1l+p0UhAAADKwAAABdcG9zdMt2b+QAAA0MAAAALQABAAAAAQAANui+fV8PPPUAAwPoAAAAAOdWspMAAAAA51aykwAe/5wDogMgAAAAAwACAAAAAAAAAAEAAAOE/zgAAAPAAB4AHgOiAAEAAAAAAAAAAAAAAAAAAAACAAEAAAACBSUABAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwLaAZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAPz8/PwAA4ADgAAOE/zgAAAOEAMgAAAAAAAAAAAAAAAAAAAAgAAAB9AAAA8AAHgAAAAIAAAADAAAAFAADAAEAAAAUAAQAIAAAAAQABAABAADgAP//AADgAP//IAEAAQAAAAAAAAAABW8AAAAEAB7/nAOiAyABAwEkAyQFJAAAASMVFQcdAgcVBwcVDwojDwIjBysCByMjJysCJyMvAiMvCTUvAjUnPQInPQIjEQcdAgcVBxUHBxUPCSMPAiMHKwIHIyMnKwInIy8CIy8KNScnNSc1NSc1NRE1NTc1NTc1Nzc1PwIxPwozNzM3OwYXMzMXMzMXFzMfEhUfAhUXFRcXFRUXFx0FBwcVFQcHFQcVDwIVDxUjIwcjIwcTJycjFTM/DTU1LwoFHQUHFRUHFQcVD2sjByMHIyMHKwUnIyMnIycjL2s1JzUnNTUnPQU3NTU3NTc1P2szNzM3MzM3OwUXMzMXMxczH2sVFxUXFRUHPQUnNTUnNSc1JzUvAzUvXSMvAyMnIycjJyMjJysFByMjByMHIwcjDwMjD10VDwMVBxUHFQcVFQcdBRcVFRcVFxUXFR8DFR9dMx8DMxczFzMXMzMXOwU3MzM3MzczNzM/AzM/XTU/AzU3NTc1NzU1AhQrAQEBAQEBAQEBAQIBAQIBAgECAQICAQICAQICAQICAQICAQIBAgECAQEBAgEBAQEBAQEBATMBAQEBAQEBAQECAQEBAgECAQIBAgIBAgIBAgICAQICAQIBAgECAQIBAQIBAQEBAQEBAQEBAQEBAQEBAQEBAQIBAQIBAgECAQIBAgIBAgJ5TgISAgESAQIQAgIOAgINAgEMAgIKAgEKAQEIAgEHAQYBBQEDAgEBAgMBBQEGAQcBAggBAQoBAgoCAgwBAg0CAg4CAhACARIBAhIbDhAqKhAODAsKCAgHBgUEBAICAgIEBAUGBwgICgsBZQEBAQEBAQEBAQEBAQECAQIBAgIBAgICAgICAwICAwIDAgMCAwMDAwMDAwMDBAMDBAMEAwQEAwQEBAQEBAQEBAQFBAQFBAQFBAUFBAUFBAUFBQUFBQUFBQUFBQUFBQYFBQUGBQUGBQUGBQYFBgUFBgUGBQYFBgUGBQYGBQYFBgUGBQYFBgUFBgUGBQYFBQYFBQYFBQUGBQUFBQUFBQUFBQUFBQUFBAUFBAUFBAUEBAUEBAUEBAQEBAQEBAQEAwQEAwQDBAMDBAMDAwMDAwMDAwIDAgMCAwICAwICAgICAgECAgECAQIBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQIBAgECAgECAgICAgIDAgIDAgMCAwIDAwMDAwMDAwMEAwMEAwQDBAQDBAQEBAQEBAQEBAUEBAUEBAUEBQUEBQUEBQUFBQUFBQUFBQUFBQUFBgUFBQYFBQYFBQYFBgUGBQUGBQYFBgUGBQYFBgYFBgUGBQYFBgUGBQUGBQYFBgUFBgUFBgUFBQYFBQUFBQUFBQUFBQUFBQUEBQUEBQUEBQQEBQQEBQQEBAQEBAQEBAQDBAQDBAMEAwMEAwMDAwMDAwMDAgMCAwIDAgIDAgICAgICAQICAQIBAgEBAQEBAQEBAQEBAUQBAQEBAQEBAQECAQEBAQIBAQIBAgIBAgICAgICAgICAgMCAgMCAwIDAwIDAwMDAwMDAwMDAwMEAwMEAwQDBAMEBAMEBAQEAwQEBAQEBAQFBAQEBAQFBAQFBAQFBAUEBAUEBQQFBQQFBAUFBAUEBQUEBQUEBQUEBQUEBQUEBQUEBQUEBQQFBQQFBAUFBAUEBQQEBQQFBAQFBAQFBAQEBAQFBAQEBAQEBAMEBAQEAwQEAwQDBAMEAwMEAwMDAwMDAwMDAwMDAgMDAgMCAwICAwICAgICAgICAgIBAgIBAgEBAgEBAQECAQEBAQEBAQEBAQEBAQEBAQEBAgEBAQECAQECAQICAQICAgICAgICAgIDAgIDAgMCAwMCAwMDAwMDAwMDAwMDBAMDBAMEAwQDBAQDBAQEBAMEBAQEBAQEBQQEBAQEBQQEBQQEBQQFBAQFBAUEBQUEBQQFBQQFBAUFBAUFBAUFBAUFBAUFBAUFBAUFBAUEBQUEBQQFBQQFBAUEBAUEBQQEBQQEBQQEBAQEBQQEBAQEBAQDBAQEBAMEBAMEAwQDBAMDBAMDAwMDAwMDAwMDAwIDAwIDAgMCAgMCAgICAgICAgICAQICAQIBAQIBAQEBAgEBAQEBAQEBARm2AgECAgECAgECAQIBAgEBAQIBAQEBAQEBAQEBAQEBAQEBAQECAQEBAgECAQIBAgIBAgIBAtjq/j4CAQICAQICAQIBAgECAQEBAgEBAQEBAQEBAQEBAQEBAQEBAQIBAQECAQIBAgECAgECAgECAeUBAgIBAgIBAgECAQIBAgEBAQEBAQEBAQEBAQEDBAEGAQEGAQEIAgEJAQIKAQELAgEMAgEMAgIMAgINAQINAgEOAQIOAQINAgENAgIMAgIMAQIMAQIKAgEKAgEJAQIIAQEGAQEFAQEEAwEBCQIBxwECAwQFBgcHCAgJCgkKCwoKCQoJCAgHBwYFBLAGBQYGBQYFBgUGBQYFBgUFBgUGBQYFBQYFBQYFBQUGBQUFBQUFBQUFBQUFBQUFBAUFBAUFBAUEBAUEBAUEBAQEBAQEBAQEAwQEAwQDBAMDBAMDAwMDAwMDAwIDAgMCAwICAwICAgICAgECAgECAQIBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQIBAgECAgECAgICAgIDAgIDAgMCAwIDAwMDAwMDAwMEAwMEAwQDBAQDBAQEBAQEBAQEBAUEBAUEBAUEBQUEBQUEBQUFBQUFBQUFBQUFBQUFBgUFBQYFBQYFBQYFBgUGBQUGBQYFBgUGBQYFBgYFBgUGBQYFBgUGBQUGBQYFBgUFBgUFBgUFBQYFBQUFBQUFBQUFBQUFBQUEBQUEBQUEBQQEBQQEBQQEBAQEBAQEBAQDBAQDBAMEAwMEAwMDAwMDAwMDAgMCAwIDAgIDAgICAgICAQICAQIBAgEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAgECAQICAQICAgICAgMCAgMCAwIDAgMDAwMDAwMDAwQDAwQDBAMEBAMEBAQEBAQEBAQEBQQEBQQEBQQFBQQFBQQFBQUFBQUFBQUFBQUFBQUGBQUFBgUFBgUFBgUGBQYFBQYFBgUGBQYkBQQFBQQFBQQFBQQFBQQFBAUFBAUEBQUEBQQFBAQFBAUEBAUEBAUEBAQEBAUEBAQEBAQEAwQEBAQDBAQDBAMEAwQDAwQDAwMDAwMDAwMDAwMCAwMCAwIDAgIDAgICAgICAgICAgECAgECAQECAQEBAQIBAQEBAQEBAQEBAQEBAQEBAQECAQEBAQIBAQIBAgIBAgICAgICAgICAgMCAgMCAwIDAwIDAwMDAwMDAwMDAwMEAwMEAwQDBAMEBAMEBAQEAwQEBAQEBAQFBAQEBAQFBAQFBAQFBAUEBAUEBQQFBQQFBAUFBAUEBQUEBQUEBQUEBQUEBQUEBQUEBQUEBQQFBQQFBAUFBAUEBQQEBQQFBAQFBAQFBAQEBAQFBAQEBAQEBAMEBAQEAwQEAwQDBAMEAwMEAwMDAwMDAwMDAwMDAgMDAgMCAwICAwICAgICAgICAgIBAgIBAgEBAgEBAQECAQEBAQEBAQEBAQEBAQEBAQEBAgEBAQECAQECAQICAQICAgICAgICAgIDAgIDAgMCAwMCAwMDAwMDAwMDAwMDBAMDBAMEAwQDBAQDBAQEBAMEBAQEBAQEBQQEBAQEBQQEBQQEBQQFBAQFBAUEBQUEBQQFBQQFBAUFBAUFBAAAAAAAAAQANgABAAAAAAABAAYAAAABAAAAAAACAAcABgADAAEECQABAAwADQADAAEECQACAA4AGVBlcGl0ZVJlZ3VsYXIAUABlAHAAaQB0AGUAUgBlAGcAdQBsAGEAcgAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAECBnBlcGl0ZQAAAA==); unicode-range: U+E000; }
body, button { font-family: Pepite, system-ui, Arial, sans-serif !important; }`;
document.head.append(police);
const argent = n => n.toLocaleString('fr-BE') + '\u00a0' + PEPITE;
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
// Plan de la salle : [x, y, largeur, hauteur] de chaque équipe, repris du plan fourni
const PLAN = {
  1: [254,118,91,45], 2: [254,163,45,91], 3: [299,163,46,91], 4: [254,254,91,45],
  5: [403,120,91,45], 6: [403,165,46,91], 7: [449,165,45,91], 8: [403,256,91,45],
  9: [254,360,91,46], 10: [254,406,45,91], 11: [299,406,46,91], 12: [254,497,91,45],
  13: [403,361,91,45], 14: [403,406,45,91], 15: [448,406,46,91], 16: [403,497,91,45]
};

function dessinerPlan() {
  const stands = donnees.stands.filter(s => PLAN[s.id]).map(s => {
    const [x, y, l, h] = PLAN[s.id];
    const rang = places.indexOf(s.id);
    const classe = vu === s.id ? 'vu' : rang >= 0 ? 'p' + (rang + 1) : '';
    return `<g class="emplacement ${classe}" data-id="${s.id}" role="button" tabindex="0" aria-label="Équipe ${s.id}">` +
      `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="5"/><text x="${x + l / 2}" y="${y + h / 2}">${s.id}</text></g>`;
  }).join('');
  $('plan').innerHTML = '<svg viewBox="66 40 534 582" xmlns="http://www.w3.org/2000/svg">' +
    '<path class="salle" d="M100 55H560L556 607H143L135 490H190V436H128Z"/>' +
    '<path class="cloison" d="M180 151L193 386"/>' +
    '<path class="porte" d="M103 82L73 85A30 30 0 0 0 105 108M558 163H534A26 26 0 0 0 558 186A26 26 0 0 0 534 207H558' +
    'M558 352A28 28 0 0 1 586 378H558M556 523A27 22 0 0 1 581 545A27 22 0 0 1 556 566M125 395L156 392A28 28 0 0 1 128 421' +
    'M135 499L165 497A28 28 0 0 1 138 525"/>' +
    '<circle class="porte" cx="101" cy="410" r="13"/><circle class="porte" cx="112" cy="515" r="13"/>' +
    stands + '</svg>';
  $('plan').querySelectorAll('.emplacement').forEach(g => {
    g.onclick = g.onkeydown = e => {
      if (e.type === 'keydown' && e.key !== 'Enter') return;
      vu = g.dataset.id;
      afficher();
      $('s' + vu).scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  });
}

function afficher() {
  dessinerPlan();
  $('stands').replaceChildren(...donnees.stands.map(s => {
    const rang = places.indexOf(s.id);
    const carte = el('div', 'stand' + (rang >= 0 ? ' choisi r' + (rang + 1) : ''));
    carte.id = 's' + s.id;
    const info = el('div', 'info');
    const b = bouton('btn', rang >= 0 ? '✓ ' + argent(donnees.montants[rang]) + ' · retirer' : 'Investir', () => {
      if (rang >= 0) { places[rang] = null; afficher(); } else choisir(s.id);
    });
    b.disabled = rang < 0 && !places.includes(null);
    info.append(el('strong', '', 'Équipe ' + s.id + ' · ' + s.nom), el('p', '', s.description),
      b);
    if (PLAN[s.id]) info.append(bouton('btn clair', '📍 Plan', () => voirSurPlan(s.id)));
    carte.append(logo(s), info);
    return carte;
  }));
  $('places').replaceChildren(...places.map((id, i) =>
    bouton('', argent(donnees.montants[i]) + ' : ' + (id ? stand(id).nom + ' ✕' : (i + 1) + (i ? 'e' : 'er') + ' choix'),
      () => { places[i] = null; afficher(); })));
  [...$('places').children].forEach((b, i) => b.classList.toggle('pris', !!places[i]));
  $('valider').disabled = places.includes(null);
}

// ----- Vote -----
const message = texte => $('message').textContent = texte;

function merci(titre, texte) {
  document.querySelector('footer')?.remove();
  const carte = el('div', 'merci');
  carte.append(el('div', 'grand', '🤝'), el('h2', '', titre), el('p', '', texte));
  $('contenu').replaceChildren(carte);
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
      merci('Merci, business angel ! 🎉', 'Vous avez investi dans ' + places.map(id => stand(id).nom).join(', ') + '.');
      confettis();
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

const STYLE_VOTE = `
.vote .plan { height: auto !important; padding: 6px; background: #fff !important; }
.plan svg { display: block; width: 100%; }
.plan .salle { fill: #fcf8e3; stroke: #a9a9b3; stroke-width: 8; }
.plan .cloison { stroke: #a9a9b3; stroke-width: 9; }
.plan .porte { fill: none; stroke: #a9a9b3; stroke-width: 2; }
.emplacement { cursor: pointer; }
.emplacement rect { fill: #fff; stroke: #525a80; stroke-width: 1.5; }
.emplacement text { font-size: 25px; font-weight: 700; fill: #111a42; text-anchor: middle; dominant-baseline: central; }
.emplacement.p1 rect { fill: #ffd166; } .emplacement.p2 rect { fill: #cbd5ee; } .emplacement.p3 rect { fill: #f4b183; }
.emplacement.vu rect { fill: #ff4d5e; animation: eclat 1s infinite; } .emplacement.vu text { fill: #fff; }
@keyframes eclat { 50% { opacity: .55; } }
body.vote { background: linear-gradient(#111a42, #1d2b63 260px, #f4f2fb 560px) no-repeat #f4f2fb; }
.vote header { background: none; border: 0; padding: 26px 16px 8px; }
.vote header h1 { font-size: 1.55rem; line-height: 1.2; }
.vote #sous { display: inline-block; margin-top: 8px; padding: 6px 14px; border-radius: 99px; background: #ffd166; color: #111a42; font-weight: 800; font-size: .85rem; }
.vote main { padding-bottom: 260px; }
.accueil { background: #fff; border-radius: 20px; padding: 20px 18px; box-shadow: 0 10px 30px rgba(10,16,50,.25); }
.accueil h2 { margin: 0 0 8px; font-size: 1.25rem; }
.accueil p { margin: 0 0 14px; line-height: 1.5; color: #46507a; }
.etapes { list-style: none; padding: 0; margin: 0 0 14px; counter-reset: e; }
.etapes li { counter-increment: e; display: flex; gap: 10px; align-items: center; margin: 8px 0; line-height: 1.35; }
.etapes li::before { content: counter(e); flex: none; width: 28px; height: 28px; border-radius: 50%; background: #111a42; color: #ffd166; display: grid; place-items: center; font-weight: 800; }
.billets { display: flex; gap: 8px; text-align: center; }
.billets div { flex: 1; border-radius: 12px; padding: 10px 2px; font-weight: 900; font-size: .95rem; }
.billets small { display: block; color: inherit; font-weight: 600; font-size: .72rem; }
.billets div:nth-child(1) { background: linear-gradient(135deg, #ffe08a, #f0ac2c); color: #111a42; }
.billets div:nth-child(2) { background: linear-gradient(135deg, #eef2fb, #b3bfda); color: #111a42; }
.billets div:nth-child(3) { background: linear-gradient(135deg, #f8c4a0, #cf8254); color: #111a42; }
.vote #contenu > h2 { margin: 26px 2px 10px; }
.vote .plan { border: 0; border-radius: 20px; box-shadow: 0 4px 16px rgba(20,30,80,.1);
  background: repeating-linear-gradient(0deg, transparent 0 29px, #eceaf6 29px 30px), repeating-linear-gradient(90deg, transparent 0 29px, #eceaf6 29px 30px), #fff; }
.vote .plan button { border: 0; border-radius: 12px; background: #e6e9fb; box-shadow: 0 3px 0 #c3c8ea; }
.vote .plan button.choisi { background: #ffd166; box-shadow: 0 3px 0 #d99a1d; }
.vote .plan button.vu { background: #ff4d5e; box-shadow: 0 0 0 7px rgba(255,77,94,.25); animation: pulse 1.2s infinite; }
.vote .stand { border: 2px solid transparent; border-radius: 20px; padding: 14px; box-shadow: 0 4px 16px rgba(20,30,80,.08); transition: transform .2s; }
.vote .stand.choisi { transform: scale(1.02); }
.vote .stand.r1 { border-color: #f0ac2c; background: #fff7e0; }
.vote .stand.r2 { border-color: #9dabcc; background: #f0f3fb; }
.vote .stand.r3 { border-color: #cf8254; background: #fdf0e7; }
.vote .logo { width: 72px; height: 72px; border-radius: 18px; background: linear-gradient(135deg, #e6e9fb, #cdd3f6); font-size: 1.3rem; }
.vote .btn { border-radius: 99px; padding: 10px 16px; font-weight: 700; margin-bottom: 4px; }
.vote footer { border-radius: 22px 22px 0 0; background: rgba(17,26,66,.97); color: #fff; padding: 12px 12px calc(12px + env(safe-area-inset-bottom)); }
.vote .places button { border: 2px dashed rgba(255,255,255,.35); border-radius: 12px; color: #fff; min-height: 46px; }
.vote .places button.pris { border-style: solid; color: #111a42; font-weight: 700; }
.vote .places button:nth-child(1).pris { background: #ffd166; border-color: #ffd166; }
.vote .places button:nth-child(2).pris { background: #dde4f4; border-color: #dde4f4; }
.vote .places button:nth-child(3).pris { background: #f4b183; border-color: #f4b183; }
.vote #valider { background: linear-gradient(135deg, #ffe08a, #f0ac2c); color: #111a42; font-weight: 800; font-size: 1.05rem; padding: 13px; }
.vote footer small { display: block; text-align: center; color: #b9c0e4; font-size: .72rem; }
.vote #message { color: #ff9aa4; text-align: center; }
.merci { background: #fff; border-radius: 22px; padding: 30px 20px; text-align: center; box-shadow: 0 10px 30px rgba(10,16,50,.25); }
.merci .grand { font-size: 4rem; }
.confetti { position: fixed; top: -2vh; width: 8px; height: 14px; animation: tombe 3.5s linear forwards; pointer-events: none; z-index: 5; }
@keyframes tombe { to { transform: translateY(105vh) rotate(720deg); } }
@keyframes pulse { 50% { transform: translate(-50%, -50%) scale(1.18); } }
`;

const ACCUEIL = `<section class="accueil">
  <h2>Bienvenue, business angel ! 🚀</h2>
  <p>Des équipes d'étudiants vous présentent leur projet. Allez à la rencontre des équipes, posez vos questions, puis investissez <b>100 000 pépites</b> (notre monnaie fictive, symbole ${PEPITE}) dans les 3 projets qui vous ont le plus convaincu. Les projets les mieux financés seront récompensés.</p>
  <ol class="etapes">
    <li>Découvrez les projets et repérez le numéro d’équipe sur le plan.</li>
    <li>Touchez « Investir » sur vos 3 favoris, en commençant par votre préféré.</li>
    <li>Confirmez avec votre compte Google. Un seul vote, définitif !</li>
  </ol>
  <div class="billets"><div>50 000 ${PEPITE}<small>1er choix</small></div><div>30 000 ${PEPITE}<small>2e choix</small></div><div>20 000 ${PEPITE}<small>3e choix</small></div></div>
</section>`;

function preparerVote() {
  document.body.className = 'vote';
  document.head.append(el('style', '', STYLE_VOTE));
  $('contenu').innerHTML = ACCUEIL + '<h2>Plan des équipes</h2><div class="plan" id="plan"></div><h2>Les équipes et leurs projets</h2><div id="stands"></div>';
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
    $('sous').textContent = ouvert ? '💎 Investissez vos 100 000 pépites' : 'Le vote est actuellement fermé.';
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
    '<div class="stat"><b id="total">0</b><span>pépites investies</span></div></div>' +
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
