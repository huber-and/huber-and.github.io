// Bedienung und 3D-Darstellung für padel-3d.html. Szenen und Flugbahnen stehen in padel-3d-szenen.js.
import {
  SZENEN, SPIELER, PLATZ, BALL, netzhoehe,
  aufbereiten, spielzeit, wiedergabezeit, ballBei, spielerBei,
} from './padel-3d-szenen.js';

const $ = id => document.getElementById(id);
const szenen = SZENEN.map(aufbereiten);
const SYMBOL = { ok: '✓', no: '✕', let: '↻' };
const wenigBewegung = matchMedia('(prefers-reduced-motion: reduce)');

const zustand = { szene: null, T: 0, laeuft: false, tempo: 0.5, kamera: 'seite', filter: 'alle' };
let buehne = null;

/* ---------- Szenenliste und Texte ---------- */

function el(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) if (v !== undefined) e.setAttribute(k, v);
  e.append(...kinder);
  return e;
}

const sichtbare = () => szenen.filter(s => zustand.filter === 'alle' || s.urteil === zustand.filter);

function listeZeichnen() {
  const teile = [];
  for (const gruppe of ['Aufschlag', 'Ballwechsel']) {
    const eintraege = sichtbare().filter(s => s.gruppe === gruppe);
    if (!eintraege.length) continue;
    teile.push(el('h3', {}, gruppe), el('ul', {}, ...eintraege.map(s => el('li', {},
      el('a', { href: '#' + s.id, 'aria-current': s === zustand.szene ? 'true' : undefined },
        el('span', { class: 'sym ' + s.urteil, 'aria-hidden': 'true' }, SYMBOL[s.urteil]),
        el('span', {}, s.titel),
        el('span', { class: 'v' }, s.urteilText))))));
  }
  $('list').replaceChildren(...teile);
}

function infoZeichnen() {
  const s = zustand.szene;
  $('info').replaceChildren(
    el('p', { class: 'verdict ' + s.urteil }, `${SYMBOL[s.urteil]} ${s.urteilText}`),
    el('h2', {}, s.titel),
    el('p', {}, s.text),
    el('p', { class: 'ref' }, el('a', { href: `padel-regeln.html#rule-${s.regel}` }, `FIP ${s.regelText} nachlesen`)));
  $('steps').replaceChildren(...s.ereignisse.map(e => {
    const b = el('button', { type: 'button', class: e.halt ? 'key' : '' }, e.label);
    b.addEventListener('click', () => { abspielen(false); springe(wiedergabezeit(s, e.t) + (e.halt ? 0.02 : 0)); });
    return el('li', {}, b);
  }));
}

function waehle(id, { autostart = !wenigBewegung.matches } = {}) {
  zustand.szene = szenen.find(s => s.id === id) ?? szenen[0];
  listeZeichnen();
  infoZeichnen();
  buehne?.ladeSzene(zustand.szene);
  springe(0);
  abspielen(autostart && !!buehne);
}

/* ---------- Wiedergabe ---------- */

function abspielen(an) {
  if (an && zustand.T >= zustand.szene.laenge) zustand.T = 0;
  zustand.laeuft = an;
  $('play').textContent = an ? 'Pause' : 'Abspielen';
  buehne?.anfordern();
}

function springe(T) {
  zustand.T = Math.max(0, Math.min(T, zustand.szene.laenge));
  anzeigen();
  buehne?.anfordern();
}

function anzeigen() {
  const { szene, T } = zustand;
  $('time').value = Math.round(1000 * T / szene.laenge);
  const s = spielzeit(szene, T);
  $('time').setAttribute('aria-valuetext', `${s.toFixed(1)} von ${szene.dauer.toFixed(1)} Sekunden`);
  [...$('steps').children].forEach((li, i) =>
    li.firstChild.classList.toggle('past', szene.ereignisse[i].t <= s + 1e-6));
}

function wechsle(schritt) {
  const l = sichtbare();
  const i = l.indexOf(zustand.szene);
  const ziel = i < 0 ? l[0] : l[(i + schritt + l.length) % l.length];
  if (ziel === zustand.szene) waehle(ziel.id); else location.hash = ziel.id;
}

function gedrueckt(attribut, wert) {
  document.querySelectorAll(`[data-${attribut}]`).forEach(b =>
    b.setAttribute('aria-pressed', String(b.dataset[attribut] === String(wert))));
}

$('play').addEventListener('click', () => abspielen(!zustand.laeuft));
$('restart').addEventListener('click', () => { springe(0); abspielen(true); });
$('prev').addEventListener('click', () => wechsle(-1));
$('next').addEventListener('click', () => wechsle(1));
$('time').addEventListener('input', e => { abspielen(false); springe(e.target.value / 1000 * zustand.szene.laenge); });
document.querySelectorAll('[data-tempo]').forEach(b => b.addEventListener('click', () => {
  zustand.tempo = Number(b.dataset.tempo);
  gedrueckt('tempo', b.dataset.tempo);
}));
document.querySelectorAll('[data-cam]').forEach(b => b.addEventListener('click', () => {
  zustand.kamera = b.dataset.cam;
  gedrueckt('cam', zustand.kamera);
  buehne?.kameraSetzen();
}));
$('filter').addEventListener('click', e => {
  const f = e.target.dataset.filter;
  if (!f) return;
  zustand.filter = f;
  gedrueckt('filter', f);
  listeZeichnen();
});
$('list').addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  if (a.hash === location.hash) { e.preventDefault(); waehle(a.hash.slice(1)); }
  // Auf schmalen Bildschirmen steht die Bühne über der Liste.
  if ($('player').getBoundingClientRect().bottom < 200 || innerWidth < 992) {
    $('player').scrollIntoView({ behavior: wenigBewegung.matches ? 'auto' : 'smooth' });
  }
});
addEventListener('hashchange', () => waehle(location.hash.slice(1)));
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return;
  if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); abspielen(!zustand.laeuft); }
  if (e.key === 'ArrowLeft') wechsle(-1);
  if (e.key === 'ArrowRight') wechsle(1);
});

/* ---------- 3D-Bühne ---------- */

async function buehneBauen() {
  const T3 = await import('./vendor/three.min.js');
  const { Vector3 } = T3;
  const renderer = new T3.WebGLRenderer({ antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  $('stage').prepend(canvas);

  const welt = new T3.Scene();
  const kamera = new T3.PerspectiveCamera(38, 16 / 9, 0.1, 120);
  const steuerung = new T3.OrbitControls(kamera, canvas);
  steuerung.enablePan = false;
  steuerung.minDistance = 3;
  steuerung.maxDistance = 42;
  steuerung.maxPolarAngle = Math.PI / 2 - 0.03;
  // Seitenscrollen nicht abfangen: Mausrad zoomt nur mit Strg/⌘, ein Finger scrollt senkrecht weiter.
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation(); }, { capture: true });
  canvas.style.touchAction = 'pan-y';

  /* Farben aus den CSS-Variablen der Seite */
  const farbe = name => new T3.Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
  const matt = (color, mehr = {}) => new T3.MeshLambertMaterial({ color, ...mehr });
  const M = {
    umgebung: matt('#888'), platz: matt('#2F7C86'), feld: matt('#4F98A0'),
    linie: new T3.MeshBasicMaterial({ color: '#F4FAF9' }),
    glas: new T3.MeshBasicMaterial({ color: '#9fd6dc', transparent: true, opacity: 0.17, side: T3.DoubleSide, depthWrite: false }),
    rahmen: matt('#1d3a40'), ball: new T3.MeshStandardMaterial({ color: '#D3EC3C', emissive: '#7d9010', roughness: 0.6 }),
    haut: matt('#d9a57e'), schuh: matt('#f4f4f0'), hose: matt('#26343a'), schlaeger: matt('#15191b'),
    paar1: matt('#F2EEE0'), paar2: matt('#E2805C'),
  };
  function farbenSetzen() {
    welt.background = farbe('--surface-2');
    M.umgebung.color = farbe('--line');
    M.platz.color = farbe('--court');
    M.feld.color = farbe('--court-box');
  }
  farbenSetzen();

  welt.add(new T3.HemisphereLight('#ffffff', '#7f9a9c', 2.1));
  const sonne = new T3.DirectionalLight('#ffffff', 2.2);
  sonne.position.set(-5, 14, 7);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 1, far: 32 });
  sonne.shadow.bias = -0.0006;
  welt.add(sonne);

  const netz3 = (geo, mat, x = 0, y = 0, z = 0, eltern = welt) => {
    const m = new T3.Mesh(geo, mat);
    m.position.set(x, y, z);
    eltern.add(m);
    return m;
  };
  const kasten = (b, h, t, mat, x, y, z) => netz3(new T3.BoxGeometry(b, h, t), mat, x, y, z);
  const boden = (b, t, mat, x, y, z) => {
    const m = netz3(new T3.PlaneGeometry(b, t), mat, x, y, z);
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    return m;
  };

  /* Platz */
  const L = PLATZ.laenge / 2, Q = PLATZ.breite / 2, AL = PLATZ.aufschlag;
  boden(80, 60, M.umgebung, 0, -0.03, 0);
  boden(2 * L, 2 * Q, M.platz, 0, 0, 0);
  boden(2 * AL, 2 * Q, M.feld, 0, 0.004, 0);
  boden(0.05, 2 * Q, M.linie, -AL, 0.012, 0);
  boden(0.05, 2 * Q, M.linie, AL, 0.012, 0);
  boden(2 * AL + 0.4, 0.05, M.linie, 0, 0.012, 0);

  /* Gitter und Netz als gekachelte Textur */
  function gitterTextur(raute, linie, breite) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.strokeStyle = linie;
    g.lineWidth = breite;
    g.beginPath();
    if (raute) for (const o of [-64, 0, 64]) { g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); }
    else { g.moveTo(0, 0); g.lineTo(64, 0); g.moveTo(0, 0); g.lineTo(0, 64); }
    g.stroke();
    const t = new T3.CanvasTexture(c);
    t.wrapS = t.wrapT = T3.RepeatWrapping;
    t.colorSpace = T3.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const maschen = (b, h, textur, masche, opacity) => {
    const map = textur.clone();
    map.repeat.set(b / masche, h / masche);
    return new T3.Mesh(new T3.PlaneGeometry(b, h), new T3.MeshBasicMaterial({ map, transparent: true, opacity, side: T3.DoubleSide, depthWrite: false }));
  };
  const zaunTextur = gitterTextur(true, '#29474d', 7);
  const netzTextur = gitterTextur(false, '#10252a', 11);

  // Ein Wandstück zwischen zwei Punkten entlang x oder z
  function wand(art, von, bis, y0, y1, fest, achse) {
    const b = bis - von, h = y1 - y0, m = (von + bis) / 2, y = (y0 + y1) / 2;
    const w = art === 'glas' ? new T3.Mesh(new T3.PlaneGeometry(b, h), M.glas) : maschen(b, h, zaunTextur, 0.16, 0.42);
    w.position.set(achse === 'x' ? m : fest, y, achse === 'x' ? fest : m);
    if (achse === 'z') w.rotation.y = Math.PI / 2;
    welt.add(w);
    const d = 0.045;
    const holm = hy => achse === 'x' ? kasten(b, d, d, M.rahmen, m, hy, fest) : kasten(d, d, b, M.rahmen, fest, hy, m);
    holm(y1);
    if (art === 'gitter' && y0 > 0) holm(y0);
  }
  const pfosten = (x, z, h) => kasten(0.07, h, 0.07, M.rahmen, x, h / 2, z);
  const rueckpfosten = { [-1]: [], 1: [] };
  for (const s of [-1, 1]) {
    wand('glas', -Q, Q, 0, PLATZ.glas, s * L, 'z');
    wand('gitter', -Q, Q, PLATZ.glas, PLATZ.rueckwand, s * L, 'z');
    for (const z of [-Q, -Q / 3, Q / 3, Q]) rueckpfosten[s].push(pfosten(s * L, z, PLATZ.rueckwand));
    for (const r of [-1, 1]) {
      const strecke = (a, b) => r > 0 ? [a, b] : [-b, -a];
      wand('glas', ...strecke(PLATZ.seitenglasAb, L), 0, PLATZ.glas, s * Q, 'x');
      wand('gitter', ...strecke(PLATZ.seitenhochAb, L), PLATZ.glas, PLATZ.rueckwand, s * Q, 'x');
      wand('gitter', ...strecke(PLATZ.tuer, PLATZ.seitenglasAb), 0, PLATZ.glas, s * Q, 'x');
      wand('gitter', ...strecke(0, PLATZ.tuer), PLATZ.tuerHoehe, PLATZ.glas, s * Q, 'x');
      pfosten(r * PLATZ.seitenhochAb, s * Q, PLATZ.rueckwand);
      for (const x of [PLATZ.tuer, 3.5, PLATZ.seitenglasAb]) pfosten(r * x, s * Q, PLATZ.glas);
    }
    // Netzhälften: außen 0,92 m, in der Mitte 0,88 m
    const n = maschen(Q, 0.84, netzTextur, 0.09, 0.62);
    n.rotation.y = Math.PI / 2;
    n.position.set(0, 0.42, s * Q / 2);
    welt.add(n);
    const band = kasten(0.03, 0.06, Q, M.linie, 0, (netzhoehe(0) + netzhoehe(Q)) / 2 - 0.03, s * Q / 2);
    band.rotation.x = -s * Math.atan((PLATZ.netzRand - PLATZ.netzMitte) / Q);
    pfosten(0, s * Q, 1.05);
  }

  /* Spielerfiguren: Blickrichtung ist +x, rechte Hand auf +z */
  const SCHULTER = 1.4, ARM = 0.95;
  const Gliedmasse = (r, l) => new T3.CapsuleGeometry(r, l, 4, 12).translate(0, -l / 2, 0);
  function figur(trikot) {
    const g = new T3.Group();
    const teil = (geo, mat, x, y, z, eltern = g) => { const m = netz3(geo, mat, x, y, z, eltern); m.castShadow = true; return m; };
    const rumpf = teil(new T3.CapsuleGeometry(0.17, 0.36, 6, 18), trikot, 0, 1.17, 0);
    rumpf.scale.set(0.8, 1, 1.1);
    teil(new T3.CylinderGeometry(0.17, 0.2, 0.26, 18), M.hose, 0, 0.84, 0).scale.set(0.85, 1, 1.05);
    teil(new T3.SphereGeometry(0.125, 20, 16), M.haut, 0, 1.68, 0);
    const schild = teil(new T3.CylinderGeometry(0.13, 0.13, 0.05, 20), trikot, 0.02, 1.75, 0);
    schild.scale.x = 1.15;
    const beine = [-1, 1].map(s => {
      const b = new T3.Group();
      b.position.set(0, 0.8, s * 0.11);
      teil(Gliedmasse(0.065, 0.66), M.haut, 0, 0, 0, b);
      teil(new T3.BoxGeometry(0.27, 0.09, 0.11), M.schuh, 0.05, -0.755, 0, b);
      g.add(b);
      return b;
    });
    const rechts = new T3.Group(), links = new T3.Group();
    rechts.position.set(0, SCHULTER, 0.1);
    links.position.set(0, SCHULTER, -0.2);
    g.add(rechts, links);
    teil(Gliedmasse(0.05, 0.48), M.haut, 0, 0, 0, rechts);
    teil(new T3.CylinderGeometry(0.02, 0.02, 0.24, 10), M.schlaeger, 0, -0.64, 0, rechts);
    const blatt = teil(new T3.CylinderGeometry(0.13, 0.13, 0.035, 28), M.schlaeger, 0, -ARM + 0.03, 0, rechts);
    blatt.rotation.z = Math.PI / 2;
    blatt.scale.set(1.15, 1, 1);
    teil(Gliedmasse(0.05, 0.5), M.haut, 0, 0, 0, links);
    welt.add(g);
    return { g, beine, rechts, links };
  }
  const figuren = {};
  for (const name of Object.keys(SPIELER)) figuren[name] = figur(name === 'A' || name === 'P' ? M.paar1 : M.paar2);

  const mat4 = new T3.Matrix4();
  // Dreht einen Arm (Ruhelage nach unten) in Richtung v; das Schlägerblatt zeigt nach vorn.
  function armRichten(arm, v, strecken = 1) {
    const y = v.clone().negate().normalize();
    let x = new Vector3(1, 0, 0).addScaledVector(y, -y.x);
    if (x.lengthSq() < 0.02) x = new Vector3(0, 1, 0).addScaledVector(y, -y.y);
    x.normalize();
    arm.quaternion.setFromRotationMatrix(mat4.makeBasis(x, y, new Vector3().crossVectors(x, y)));
    arm.scale.y = strecken;
  }
  const RUHE = new Vector3(0.55, -0.72, 0.18), RUHE_L = new Vector3(0.45, -0.8, 0.1);
  const weich = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

  function figurStellen(name, sz, s) {
    const f = figuren[name], ort = spielerBei(sz, name, s), basis = SPIELER[name].richtung;
    const schlaege = sz.schlaege.filter(h => h.wer === name);
    const h = schlaege.reduce((a, b) => !a || Math.abs(b.t - s) < Math.abs(a.t - s) ? b : a, null);
    f.g.position.set(ort.x, 0, ort.z);
    // Blickrichtung, bei Schlägen nach hinten kurz umdrehen
    let winkel = basis > 0 ? 0 : Math.PI;
    if (h && h.blick !== basis) winkel += Math.PI * weich((s - h.t + 0.55) / 0.35) * (1 - weich((s - h.t - 0.35) / 0.4));
    f.g.rotation.y = winkel;
    f.g.updateMatrixWorld(true);

    const lauf = Math.min(ort.tempo / 3, 1), phase = (Math.abs(ort.x) + Math.abs(ort.z)) * 4.2;
    f.beine[0].rotation.z = Math.sin(phase) * 0.6 * lauf + 0.14 * (1 - lauf);
    f.beine[1].rotation.z = -Math.sin(phase) * 0.6 * lauf - 0.14 * (1 - lauf);

    let v = RUHE.clone();
    if (h) {
      const lokal = p => f.rechts.worldToLocal(new Vector3(...p));
      f.rechts.rotation.set(0, 0, 0);
      f.rechts.scale.set(1, 1, 1);
      f.rechts.updateMatrixWorld(true);
      const treff = lokal(h.p), dt = s - h.t, hoch = h.p[1] > 1.9;
      const aus = hoch ? new Vector3(-0.55, 0.45, 0.35) : new Vector3(-0.6, h.p[1] < 1 ? -0.35 : 0.1, 0.65);
      const nach = h.ausschwung ? lokal(h.ausschwung) : hoch ? new Vector3(0.7, -0.5, -0.1) : new Vector3(0.65, 0.35, -0.35);
      if (dt > -0.6 && dt <= -0.22) v.lerp(aus, weich((dt + 0.6) / 0.38));
      else if (dt > -0.22 && dt <= 0) v = aus.clone().lerp(treff, Math.pow((dt + 0.22) / 0.22, 1.5));
      else if (dt > 0 && dt <= 0.2) v = treff.clone().lerp(nach, weich(dt / 0.2));
      else if (dt > 0.2 && dt < 0.7) v = nach.clone().lerp(RUHE, weich((dt - 0.2) / 0.5));
      const naehe = 1 - weich((Math.abs(dt) - 0.05) / 0.25);
      armRichten(f.rechts, v, 1 + (Math.max(0.6, Math.min(1.35, v.length() / ARM)) - 1) * naehe);
    } else armRichten(f.rechts, v);

    // Die freie Hand hält beim Aufschlag den Ball.
    const loslassen = sz.ball[0].art === 'hand' && name === 'A' ? sz.ball[1].d : -1;
    let l = RUHE_L.clone(), laenge = 1;
    if (s < loslassen + 0.25) {
      f.links.rotation.set(0, 0, 0);
      f.links.scale.set(1, 1, 1);
      f.links.updateMatrixWorld(true);
      const hand = f.links.worldToLocal(new Vector3(...sz.ball[0].p));
      const u = weich((s - loslassen) / 0.25);
      l = hand.clone().lerp(RUHE_L, u);
      laenge = 1 + (hand.length() / 0.62 - 1) * (1 - u);
    }
    armRichten(f.links, l, laenge);
  }

  /* Ball, Leuchtspur, Markierungen */
  const ball = netz3(new T3.SphereGeometry(BALL, 24, 18), M.ball);
  ball.castShadow = true;
  const SPUR_MAX = 700, SPUR_DT = 0.008;
  const spur = new T3.InstancedMesh(new T3.SphereGeometry(0.034, 8, 6), new T3.MeshBasicMaterial({ color: '#ffffff' }), SPUR_MAX);
  spur.frustumCulled = false;
  welt.add(spur);
  const ring = netz3(new T3.TorusGeometry(0.24, 0.028, 10, 40), new T3.MeshBasicMaterial({ color: '#fff', depthTest: false }));
  ring.renderOrder = 5;
  const huefte = netz3(new T3.TorusGeometry(0.42, 0.014, 8, 48), new T3.MeshBasicMaterial({ color: '#F4FAF9' }));
  huefte.rotation.x = Math.PI / 2;
  const punkte = [];
  const URTEIL_FARBE = { ok: '#D3EC3C', no: '#FF6B45', let: '#FFD24A' };

  let aktuell = null;
  function ladeSzene(sz) {
    aktuell = sz;
    canvas.setAttribute('aria-label', `3D-Animation: ${sz.titel}. ${sz.urteilText}.`);
    const normal = new T3.Color('#EAF6A0'), danach = new T3.Color(URTEIL_FARBE[sz.urteil]), m = new T3.Matrix4();
    const anzahl = Math.min(SPUR_MAX, Math.floor(sz.dauer / SPUR_DT));
    for (let i = 0; i < anzahl; i++) {
      const s = i * SPUR_DT;
      spur.setMatrixAt(i, m.makeTranslation(...ballBei(sz, s)));
      spur.setColorAt(i, s >= sz.halte[0] ? danach : normal);
    }
    spur.instanceMatrix.needsUpdate = true;
    spur.instanceColor.needsUpdate = true;
    ring.material.color.set(URTEIL_FARBE[sz.urteil]);
    huefte.visible = sz.hilfe === 'huefte';
    // Abdrücke für alle Bodenkontakte
    punkte.splice(0).forEach(p => { welt.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); });
    for (const e of sz.ereignisse.filter(e => e.art === 'boden')) {
      const mesh = netz3(new T3.RingGeometry(0.12, 0.17, 32), new T3.MeshBasicMaterial({ color: e.halt ? URTEIL_FARBE[sz.urteil] : '#F4FAF9' }), e.p[0], 0.02, e.p[2]);
      mesh.rotation.x = -Math.PI / 2;
      punkte.push({ mesh, t: e.t });
    }
    kameraSetzen();
  }

  /* Kamera */
  let fahrt = null;
  function kameraZiel() {
    const sz = aktuell, [fx, fz] = sz.fokus;
    const quer = 2 * Math.atan(Math.tan(kamera.fov * Math.PI / 360) * kamera.aspect);
    if (zustand.kamera === 'oben') {
      const h = Math.max(11.5 / Math.tan(quer / 2), 6.2 / Math.tan(kamera.fov * Math.PI / 360));
      return { pos: new Vector3(0, h, 0.02), blick: new Vector3(0, 0, 0) };
    }
    if (zustand.kamera === 'spieler') {
      const h = sz.schlaege.find(h => Math.abs(h.t - sz.halte[0]) < 0.3) ?? sz.schlaege.at(-1);
      const r = SPIELER[h.wer].richtung;
      return { pos: new Vector3(h.ort[0] - r * 4.6, 2.7, h.ort[1] * 0.75), blick: new Vector3(h.ort[0] + r * 5, 0.7, h.ort[1] * 0.2) };
    }
    const breite = sz.abstand ?? 23; // so viele Meter Platzlänge sollen ins Bild
    const d = breite / 2 / Math.tan(quer / 2) * (kamera.aspect < 1.2 ? 0.88 : 1);
    const blick = new Vector3(fx, 0.9, fz);
    return { pos: blick.clone().add(new Vector3(...(sz.von ?? [-0.08, 0.46, 0.88])).normalize().multiplyScalar(d)), blick };
  }
  function kameraSetzen(sofort = wenigBewegung.matches) {
    if (!aktuell) return;
    const z = kameraZiel();
    if (sofort || !fahrt && !kamera.userData.bereit) {
      kamera.position.copy(z.pos);
      steuerung.target.copy(z.blick);
      kamera.userData.bereit = true;
      fahrt = null;
    } else fahrt = { p0: kamera.position.clone(), b0: steuerung.target.clone(), ...z, u: 0 };
    anfordern();
  }
  steuerung.addEventListener('start', () => { fahrt = null; });
  steuerung.addEventListener('change', () => anfordern());

  /* Zeichnen – nur bei Bedarf */
  const marke = $('mark'), hilf = new Vector3();
  function zeichnen() {
    const sz = aktuell, s = spielzeit(sz, zustand.T);
    for (const name of Object.keys(figuren)) figurStellen(name, sz, s);
    ball.position.set(...ballBei(sz, s));
    spur.count = Math.max(0, Math.min(SPUR_MAX, Math.floor(s / SPUR_DT)));
    for (const p of punkte) p.mesh.visible = p.t <= s + 1e-6;
    if (huefte.visible) { const o = spielerBei(sz, 'A', s); huefte.position.set(o.x, 1, o.z); }

    const e = sz.ereignisse.find(e => e.halt), zeigen = s >= e.t - 1e-6;
    ring.visible = zeigen;
    ring.position.set(...e.marke);
    ring.quaternion.copy(kamera.quaternion);
    // Pfosten der Rückwand ausblenden, wenn die Kamera dahinter steht
    for (const r of [-1, 1]) for (const m of rueckpfosten[r]) m.visible = kamera.position.x * r < L || kamera.position.y > 5;
    renderer.render(welt, kamera);

    marke.hidden = !zeigen;
    if (zeigen) {
      if (marke.textContent !== e.label) marke.textContent = e.label;
      marke.className = 'mark ' + sz.urteil;
      hilf.set(...e.marke).project(kamera);
      const b = $('stage').clientWidth, h = $('stage').clientHeight, mb = marke.offsetWidth, mh = marke.offsetHeight;
      const x = Math.max(6, Math.min(b - mb - 6, (hilf.x + 1) / 2 * b - mb / 2));
      let y = (1 - hilf.y) / 2 * h - mh - 34;
      if (y < 56) y = Math.min(h - mh - 6, (1 - hilf.y) / 2 * h + 34);
      marke.style.transform = `translate(${x}px, ${Math.max(56, y)}px)`;
    }
  }

  let bild = 0, zuletzt = 0, imBild = true;
  function anfordern() { if (!bild && imBild && aktuell) bild = requestAnimationFrame(takt); }
  function takt(jetzt) {
    bild = 0;
    const dt = Math.min((jetzt - zuletzt) / 1000, 0.05);
    zuletzt = jetzt;
    if (zustand.laeuft) {
      zustand.T += dt * zustand.tempo;
      if (zustand.T >= zustand.szene.laenge) { zustand.T = zustand.szene.laenge; abspielen(false); }
      anzeigen();
    }
    if (fahrt) {
      const f = fahrt;
      f.u = Math.min(1, f.u + dt / 0.7);
      kamera.position.lerpVectors(f.p0, f.pos, weich(f.u));
      steuerung.target.lerpVectors(f.b0, f.blick, weich(f.u));
      steuerung.update();
      if (f.u >= 1) fahrt = null;
    } else steuerung.update();
    zeichnen();
    if (zustand.laeuft || fahrt) anfordern();
  }

  new IntersectionObserver(([e]) => { imBild = e.isIntersecting; anfordern(); }).observe(canvas);
  let altesFormat = 0;
  new ResizeObserver(() => {
    const b = $('stage').clientWidth, h = $('stage').clientHeight;
    if (!b || !h) return;
    renderer.setSize(b, h, false);
    kamera.aspect = b / h;
    kamera.updateProjectionMatrix();
    if (Math.abs(kamera.aspect - altesFormat) > 0.02) { altesFormat = kamera.aspect; kameraSetzen(true); }
    // Direkt zeichnen, sonst bleibt der Canvas nach der Größenänderung kurz leer.
    if (aktuell) zeichnen();
  }).observe($('stage'));
  const themaNeu = () => { farbenSetzen(); anfordern(); };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', themaNeu);

  return { ladeSzene, kameraSetzen, anfordern };
}

/* ---------- Start ---------- */

waehle(location.hash.slice(1), { autostart: false });
buehneBauen().then(b => {
  buehne = b;
  $('fallback').hidden = true;
  waehle(zustand.szene.id);
}).catch(fehler => {
  console.error(fehler);
  $('fallback').textContent = 'Die 3D-Ansicht lässt sich in diesem Browser nicht starten. Die Erklärungen zu allen Szenen funktionieren trotzdem.';
  document.querySelectorAll('.controls, .cams, .steps').forEach(e => { e.hidden = true; });
});
