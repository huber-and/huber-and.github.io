// Szenendaten und Flugbahnen für padel-3d.html – bewusst ohne Three.js, damit sie sich mit Node prüfen lassen.
//
// Koordinaten in Metern: x = Platzlänge (Netz bei 0, Rückwände bei ±10), y = Höhe, z = Breite (Seitenwände bei ±5).
// Paar A/P spielt auf der Seite x < 0, Paar R/M auf x > 0.

export const G = 9.81;
export const BALL = 0.09; // größer als in Wirklichkeit (0,033 m), damit der Ball sichtbar bleibt

export const PLATZ = {
  laenge: 20, breite: 10, aufschlag: 6.95,
  netzMitte: 0.88, netzRand: 0.92,
  glas: 3, rueckwand: 4,          // Rückwand: 3 m Glas, darüber 1 m Gitter
  seitenglasAb: 6,                // Seiten (Variante 2): 4 m Glas je Ende
  seitenhochAb: 8,                // auf den letzten 2 m Gitter bis 4 m Höhe
  tuer: 1, tuerHoehe: 2,
};

export const netzhoehe = z =>
  PLATZ.netzMitte + (PLATZ.netzRand - PLATZ.netzMitte) * Math.abs(z) / (PLATZ.breite / 2);

const W = PLATZ.laenge / 2 - BALL;  // Ballmitte bei Kontakt mit der Rückwand
const S = PLATZ.breite / 2 - BALL;  // Ballmitte bei Kontakt mit der Seitenwand
const B = BALL;                     // Ballmitte bei Kontakt mit dem Boden

export const SPIELER = {
  A: { richtung: 1,  start: [-7.7, 2.3] },
  P: { richtung: 1,  start: [-2.6, -2.6] },
  R: { richtung: -1, start: [8.6, -2.6] },
  M: { richtung: -1, start: [2.6, 2.8] },
};

const STANDARD_LABEL = { schlag: 'Schlag', boden: 'Boden', glas: 'Glas', gitter: 'Gitter', netz: 'Netz' };

// Ball in der Hand, einmal auftippen, von unten schlagen.
const aufschlag = (treff = {}) => [
  { art: 'hand', p: [-7.45, 1.05, 2.6] },
  { art: 'hand', p: [-7.45, 1.05, 2.6], d: 0.35 },
  { art: 'boden', p: [-7.42, B, 2.8], d: 0.3, label: 'Auftippen' },
  { art: 'schlag', wer: 'A', p: [-7.4, 0.75, 3], d: 0.3, label: 'Aufschlag', ...treff },
];

// d = Flugzeit vom vorigen Punkt in Sekunden. Aus Start, Ziel und Flugzeit folgt die Parabel.
// fokus, abstand (Bildbreite in Metern) und von (Blickrichtung) stellen die Kamera „Seite“ ein.
// halt = entscheidender Moment: Die Wiedergabe hält kurz an und markiert ihn.
export const SZENEN = [
  /* ---------- Aufschlag ---------- */
  {
    id: 'aufschlag-glas', gruppe: 'Aufschlag', urteil: 'ok', urteilText: 'Aufschlag gültig',
    titel: 'Boden, dann Glas',
    text: 'Der Ball springt zuerst im diagonalen Aufschlagfeld auf und geht danach an die Glaswand. Der Ballwechsel läuft, der Rückschläger darf den Abpraller spielen.',
    regel: 7, regelText: 'Rule 7', fokus: [0, 0], start: { R: [8.4, -0.4] },
    ball: [
      ...aufschlag(),
      { art: 'boden', p: [5.6, B, -1.9], d: 0.9, label: 'Boden im Aufschlagfeld' },
      { art: 'glas', p: [W, 0.95, -3.5], d: 0.42, halt: 'Glas: gültig' },
      { art: 'schlag', wer: 'R', p: [7.6, 0.75, -4.1], d: 0.42, label: 'Rückschlag' },
      { art: 'boden', p: [-5, B, 0.4], d: 1.3 },
    ],
  },
  {
    id: 'aufschlag-gitter', gruppe: 'Aufschlag', urteil: 'no', urteilText: 'Aufschlagfehler',
    titel: 'Boden, dann Gitter',
    text: 'Der Ball landet richtig im Feld, berührt aber vor dem zweiten Aufsprung das Metallgitter. Beim Aufschlag ist das ein Fehler – im laufenden Ballwechsel wäre es erlaubt.',
    regel: 7, regelText: 'Rule 7 e', fokus: [0, 0],
    ball: [
      ...aufschlag(),
      { art: 'boden', p: [4.2, B, -4.3], d: 0.85, label: 'Boden im Aufschlagfeld' },
      { art: 'gitter', p: [5.17, 0.45, -S], d: 0.12, halt: 'Gitter: Fehler' },
      { art: 'boden', p: [6.1, B, -4.4], d: 0.4, still: true },
    ],
  },
  {
    id: 'aufschlag-falsches-feld', gruppe: 'Aufschlag', urteil: 'no', urteilText: 'Aufschlagfehler',
    titel: 'Falsches Aufschlagfeld',
    text: 'Der Aufschlag muss diagonal gespielt werden. Hier springt der Ball im gegenüberliegenden statt im diagonalen Feld auf. Die Linien des richtigen Feldes zählen als gut.',
    regel: 7, regelText: 'Rule 7 c', fokus: [0, 0], start: { M: [2.6, 3.9] },
    ball: [
      ...aufschlag(),
      { art: 'boden', p: [4.6, B, 1.5], d: 0.85, halt: 'Falsches Feld: Fehler' },
      { art: 'boden', p: [8.6, B, 1], d: 0.6, still: true },
    ],
  },
  {
    id: 'aufschlag-let', gruppe: 'Aufschlag', urteil: 'let', urteilText: 'Let: Wiederholung',
    titel: 'Netzkante, dann richtiges Feld',
    text: 'Der Ball streift das Netz und landet trotzdem im richtigen Aufschlagfeld. Das ist kein Fehler: Der Aufschlag wird wiederholt, sofern der Ball vor dem zweiten Aufsprung nicht noch das Gitter berührt.',
    regel: 9, regelText: 'Rule 9', fokus: [0, 0],
    ball: [
      ...aufschlag(),
      { art: 'netz', p: [0, 0.96, 0.2], d: 0.55, label: 'Netzkante' },
      { art: 'boden', p: [2.4, B, -0.75], d: 0.55, halt: 'Richtiges Feld: Let' },
      { art: 'boden', p: [4.1, B, -1.4], d: 0.45, still: true },
    ],
  },
  {
    id: 'aufschlag-huefte', gruppe: 'Aufschlag', urteil: 'no', urteilText: 'Aufschlagfehler',
    titel: 'Treffpunkt über der Hüfte',
    text: 'Beim Aufschlag muss der Ball auf oder unter Hüfthöhe getroffen werden. Der Ring zeigt die Hüfthöhe – hier liegt der Treffpunkt deutlich darüber.',
    regel: 6, regelText: 'Rule 6', fokus: [-6.6, 2.2], abstand: 5, von: [0.6, 0.45, 0.45], von: [0.75, 0.3, 0.45], hilfe: 'huefte',
    ball: [
      ...aufschlag({ p: [-7.4, 1.5, 3], d: 0.35, label: undefined, halt: 'Über Hüfthöhe: Fehler' }),
      { art: 'boden', p: [5.4, B, -1.9], d: 0.95, still: true },
    ],
  },
  {
    id: 'aufschlag-linie', gruppe: 'Aufschlag', urteil: 'no', urteilText: 'Aufschlagfehler',
    titel: 'Fuß auf der Aufschlaglinie',
    text: 'Der Aufschläger darf weder die Aufschlaglinie noch die gedachte Verlängerung der Mittellinie berühren, bis der Ball geschlagen ist.',
    regel: 6, regelText: 'Rule 6', fokus: [-6.6, 2.2], abstand: 5, von: [0.6, 0.45, 0.45], start: { A: [-7.13, 2.3] },
    ball: [
      { art: 'hand', p: [-7.02, 1.05, 2.6] },
      { art: 'hand', p: [-7.02, 1.05, 2.6], d: 0.35 },
      { art: 'boden', p: [-7.04, B, 2.8], d: 0.3, label: 'Auftippen' },
      { art: 'schlag', wer: 'A', p: [-7.06, 0.75, 3], versatz: [0.07, 0.7], d: 0.3, halt: 'Linie berührt: Fehler', marke: [-6.95, 0.04, 2.42] },
      { art: 'boden', p: [5.4, B, -1.9], d: 0.9, still: true },
    ],
  },
  {
    id: 'return-volley', gruppe: 'Aufschlag', urteil: 'no', urteilText: 'Punkt für den Aufschläger',
    titel: 'Aufschlag aus der Luft angenommen',
    text: 'Der Rückschläger muss den Aufschlag erst aufspringen lassen. Trifft der Ball ihn oder seinen Schläger vorher, geht der Punkt an das Aufschlagpaar.',
    regel: 8, regelText: 'Rule 8', fokus: [0, 0], start: { R: [6.4, -1.4] },
    ball: [
      ...aufschlag(),
      { art: 'schlag', wer: 'R', p: [4.2, 0.55, -1.37], d: 0.8, halt: 'Kein Aufsprung: Punktverlust' },
      { art: 'boden', p: [-5.4, B, -0.2], d: 1.1, still: true },
    ],
  },

  /* ---------- Ballwechsel: erlaubt ---------- */
  {
    id: 'glas-rueckschlag', gruppe: 'Ballwechsel', urteil: 'ok', urteilText: 'Weiter im Spiel',
    titel: 'Boden, Glas, Rückschlag',
    text: 'Nach dem ersten Aufsprung darf der Ball Glas oder Gitter berühren. Er muss nur zurückgespielt werden, bevor er ein zweites Mal aufspringt.',
    regel: 12, regelText: 'Rule 12', fokus: [0, 0], start: { M: [4.5, 3.4] },
    ball: [
      { art: 'schlag', wer: 'A', p: [-7.5, 0.9, 1.5] },
      { art: 'boden', p: [6.2, B, 2.1], d: 1, label: 'Erster Aufsprung' },
      { art: 'glas', p: [W, 1.1, 2.3], d: 0.4 },
      { art: 'schlag', wer: 'M', p: [8.4, 0.75, 2.4], d: 0.32, halt: 'Vor dem 2. Aufsprung: erlaubt' },
      { art: 'boden', p: [-6, B, -1], d: 1.25, label: 'Boden im Gegnerfeld' },
    ],
  },
  {
    id: 'eigenes-glas', gruppe: 'Ballwechsel', urteil: 'ok', urteilText: 'Erlaubt',
    titel: 'Über die eigene Glaswand',
    text: 'Der Ball darf an das eigene Glas gespielt werden und von dort direkt über das Netz fliegen. Wichtig: Glas, nicht Gitter – und vorher kein Bodenkontakt auf der eigenen Seite.',
    regel: 14, regelText: 'Rule 14 b', fokus: [0, 0],
    ball: [
      { art: 'schlag', wer: 'M', p: [5.5, 1, 1] },
      { art: 'boden', p: [-6.5, B, 1.6], d: 1 },
      { art: 'schlag', wer: 'A', blick: -1, p: [-8.8, 0.9, 1.85], d: 0.42, label: 'Schlag nach hinten' },
      { art: 'glas', p: [-W, 1.8, 1.95], d: 0.15, halt: 'Eigenes Glas: erlaubt' },
      { art: 'boden', p: [4.5, B, 0.4], d: 1.35, label: 'Boden im Gegnerfeld' },
    ],
  },
  {
    id: 'smash-hinaus', gruppe: 'Ballwechsel', urteil: 'ok', urteilText: 'Punktgewinn',
    titel: 'Smash aus dem Platz',
    text: 'Der Ball springt im gegnerischen Feld auf und fliegt danach über die Rückwand hinaus. Das ist ein korrekter Schlag und meist der Punkt – es sei denn, Spiel außerhalb ist zugelassen und der Ball wird von dort zurückgespielt.',
    regel: 14, regelText: 'Rule 14 d', fokus: [2.5, 0], abstand: 25,
    ball: [
      { art: 'schlag', wer: 'R', p: [8.2, 0.8, -2.4], label: 'Lob' },
      { art: 'schlag', wer: 'P', p: [-1.6, 2.5, -0.5], versatz: [0.15, 0.3], d: 1.55, label: 'Smash' },
      { art: 'boden', p: [3.5, B, -1.1], d: 0.22, label: 'Boden im Gegnerfeld' },
      { art: 'boden', p: [16.5, B, -2.7], d: 1.9, still: true, durch: { x: 10, halt: 'Über die Wand: Punkt' } },
    ],
  },
  {
    id: 'ueber-das-netz', gruppe: 'Ballwechsel', urteil: 'ok', urteilText: 'Erlaubt',
    titel: 'Ball springt übers Netz zurück',
    text: 'Der Ball ist im Feld aufgesprungen und fliegt vom Glas über das Netz zurück. Nur dann darf man hinübergreifen und ihn auf der anderen Seite spielen – ohne Netz, Pfosten oder Gegnerfeld zu berühren.',
    regel: 14, regelText: 'Rule 14 g', fokus: [3, 0], abstand: 19, start: { R: [4.4, -3] },
    ball: [
      { art: 'schlag', wer: 'P', p: [-2.2, 2.5, 0.4], versatz: [0.15, 0.3], label: 'Smash' },
      { art: 'boden', p: [5, B, -0.6], d: 0.28 },
      { art: 'glas', p: [W, 2.6, -1.3], d: 0.38 },
      { art: 'schlag', wer: 'R', p: [-0.4, 1.5, -2.6], versatz: [0.8, 0.3], d: 1, halt: 'Netz nicht berührt: erlaubt' },
      { art: 'boden', p: [-3.4, B, -3.7], d: 0.35 },
    ],
  },

  /* ---------- Ballwechsel: verboten ---------- */
  {
    id: 'direkt-ans-glas', gruppe: 'Ballwechsel', urteil: 'no', urteilText: 'Punktverlust',
    titel: 'Direkt an die gegnerische Wand',
    text: 'Der Ball muss auf der gegnerischen Seite zuerst den Boden berühren. Trifft er direkt Glas oder Gitter, ist der Punkt verloren.',
    regel: 13, regelText: 'Rule 13 g', fokus: [0, 0],
    ball: [
      { art: 'schlag', wer: 'A', p: [-6, 1, 1.5] },
      { art: 'glas', p: [W, 1.6, -0.6], d: 0.95, halt: 'Kein Bodenkontakt: Fehler' },
      { art: 'boden', p: [8, B, -0.9], d: 0.5, still: true },
    ],
  },
  {
    id: 'zweiter-aufsprung', gruppe: 'Ballwechsel', urteil: 'no', urteilText: 'Punktverlust',
    titel: 'Zweiter Aufsprung',
    text: 'Der Ball springt auf der eigenen Seite zum zweiten Mal auf, bevor er zurückgespielt wird. Der Punkt geht an das Paar, das geschlagen hat.',
    regel: 13, regelText: 'Rule 13 c', fokus: [0, 0], start: { R: [9, 0.6] },
    wege: { R: [[0.9, 9, 0.6], [1.9, 7.9, -0.9]] },
    ball: [
      { art: 'schlag', wer: 'A', p: [-7, 0.9, 1.5] },
      { art: 'boden', p: [4.6, B, -2.4], d: 1, label: 'Erster Aufsprung' },
      { art: 'boden', p: [7.2, B, -3.2], d: 0.7, halt: '2. Aufsprung: Punktverlust' },
      { art: 'boden', p: [8.6, B, -3.65], d: 0.4, still: true },
    ],
  },
  {
    id: 'eigenes-gitter', gruppe: 'Ballwechsel', urteil: 'no', urteilText: 'Punktverlust',
    titel: 'Ans eigene Gitter gespielt',
    text: 'Der Umweg über die eigene Wand gilt nur für Glas. Berührt der Ball nach dem eigenen Schlag das Gitter oder den Boden der eigenen Seite, ist der Punkt verloren.',
    regel: 13, regelText: 'Rule 13 l', fokus: [-3, 3], abstand: 9, von: [0.45, 0.42, -0.75], start: { A: [-6.4, 2.6] },
    ball: [
      { art: 'schlag', wer: 'M', p: [5, 1, 1.6] },
      { art: 'boden', p: [-3, B, 3.2], d: 0.85 },
      { art: 'schlag', wer: 'A', p: [-4.3, 0.85, 3.9], d: 0.33 },
      { art: 'gitter', p: [-3.2, 1.3, S], d: 0.13, halt: 'Eigenes Gitter: Fehler' },
      { art: 'boden', p: [-1.9, B, 3.7], d: 0.5, still: true },
    ],
  },
  {
    id: 'netz-beruehrt', gruppe: 'Ballwechsel', urteil: 'no', urteilText: 'Punktverlust',
    titel: 'Netz berührt',
    text: 'Der Volley selbst ist gut, aber der Schläger berührt beim Ausschwingen das Netz. Solange der Ball im Spiel ist, dürfen weder Spieler noch Schläger oder Kleidung Netz und Pfosten berühren.',
    regel: 13, regelText: 'Rule 13 a', fokus: [0.2, -1.2], abstand: 7, von: [0.6, 0.35, 0.75],
    ball: [
      { art: 'schlag', wer: 'M', p: [4.5, 1, 0.6] },
      { art: 'schlag', wer: 'P', p: [-0.6, 1.25, -1.2], d: 0.5, label: 'Volley', ausschwung: [-0.04, 0.86, -1.35] },
      { art: 'boden', p: [4.6, B, -3.2], d: 0.55, still: true, durch: { dt: 0.2, halt: 'Netz berührt: Fehler', marke: [0, 0.86, -1.35] } },
    ],
  },
  {
    id: 'zu-frueh-am-netz', gruppe: 'Ballwechsel', urteil: 'no', urteilText: 'Punktverlust',
    titel: 'Ball vor dem Netz abgefangen',
    text: 'Der Ball darf erst geschlagen werden, wenn er das Netz überquert hat. Hinübergreifen und ihn schon auf der gegnerischen Seite treffen kostet den Punkt. Ausschwingen über das Netz ist dagegen erlaubt.',
    regel: 13, regelText: 'Rule 13 f', fokus: [0.2, -1.2], abstand: 7, von: [0.6, 0.35, 0.75], start: { P: [-1.3, -1.5] },
    ball: [
      { art: 'schlag', wer: 'M', p: [4.5, 0.9, 0.6] },
      { art: 'schlag', wer: 'P', p: [0.4, 1.45, -1.1], versatz: [0.8, 0.35], d: 0.45, halt: 'Noch nicht über dem Netz: Fehler' },
      { art: 'boden', p: [4, B, -2.8], d: 0.4, still: true },
    ],
  },
];

/* ---------- Berechnung ---------- */

const HALT = 1.1;    // Pause im entscheidenden Moment
const NACHLAUF = 0.9;

function flug(a, b, d, hand) {
  if (hand) return () => [...b];
  const vy = (b[1] - a[1]) / d + G * d / 2;
  return t => [
    a[0] + (b[0] - a[0]) * t / d,
    a[1] + vy * t - G * t * t / 2,
    a[2] + (b[2] - a[2]) * t / d,
  ];
}

// Ergänzt eine Szene um absolute Zeiten, Ereignisse und Laufwege.
export function aufbereiten(szene) {
  const segmente = [], ereignisse = [], schlaege = [];
  let t = 0;
  szene.ball.forEach((k, i) => {
    if (i > 0) {
      const vor = szene.ball[i - 1];
      const seg = { von: t, bis: t + k.d, pos: flug(vor.p, k.p, k.d, k.art === 'hand'), start: vor, ziel: k };
      segmente.push(seg);
      if (k.durch) {
        const dt = k.durch.dt ?? k.d * (k.durch.x - vor.p[0]) / (k.p[0] - vor.p[0]);
        const p = seg.pos(dt);
        ereignisse.push({ t: t + dt, p, marke: k.durch.marke ?? p, label: k.durch.halt, halt: true, art: 'durch' });
      }
      t += k.d;
    }
    if (k.art === 'schlag') schlaege.push({ ...k, t });
    if (k.art !== 'hand' && !k.still) {
      ereignisse.push({
        t, p: k.p, marke: k.marke ?? k.p, art: k.art, wer: k.wer,
        label: k.halt ?? k.label ?? STANDARD_LABEL[k.art], halt: !!k.halt,
      });
    }
  });
  ereignisse.sort((a, b) => a.t - b.t);

  const wege = {};
  for (const [name, s] of Object.entries(SPIELER)) {
    const r = s.richtung;
    const start = szene.start?.[name] ?? s.start;
    const frames = [];
    for (const h of schlaege.filter(h => h.wer === name)) {
      const blick = h.blick ?? r;
      const [vx, vz] = h.versatz ?? [0.3, 0.7];
      // Der Ball liegt vor dem Spieler (vx) und auf seiner Schlaghandseite (vz).
      const seitlich = blick * vz;
      const vorn = h.versatz && h.wer === 'R' ? r * vx : blick * vx;
      h.ort = [h.p[0] - vorn, h.p[2] - seitlich];
      h.blick = blick;
      const letzter = frames.at(-1);
      if (!letzter) {
        if (h.t < 0.3) frames.push([0, ...h.ort]);
        else frames.push([0, ...start], [Math.max(0, h.t - 1.1), ...start]);
      } else frames.push([Math.max(letzter[0], h.t - 1.1), letzter[1], letzter[2]]);
      frames.push([Math.max(h.t - 0.1, frames.at(-1)[0]), ...h.ort], [h.t + 0.15, ...h.ort]);
    }
    if (!frames.length) frames.push([0, ...start]);
    if (szene.wege?.[name]) frames.push(...szene.wege[name]);
    wege[name] = frames;
  }

  const dauer = t;
  const halte = ereignisse.filter(e => e.halt).map(e => e.t);
  return { ...szene, segmente, ereignisse, schlaege, wege, dauer, halte, laenge: dauer + halte.length * HALT + NACHLAUF };
}

// Wiedergabezeit (mit Pausen) -> Spielzeit, und zurück.
export function spielzeit(sz, T) {
  let s = T;
  for (const h of sz.halte) {
    if (s <= h) break;
    s = Math.max(h, s - HALT);
  }
  return Math.min(s, sz.dauer);
}
export function wiedergabezeit(sz, s) {
  return s + sz.halte.filter(h => h < s).length * HALT;
}

export function ballBei(sz, s) {
  const seg = sz.segmente.find(g => s <= g.bis) ?? sz.segmente.at(-1);
  return seg.pos(Math.min(s, seg.bis) - seg.von);
}

export function spielerBei(sz, name, s) {
  const f = sz.wege[name];
  if (s <= f[0][0]) return { x: f[0][1], z: f[0][2], tempo: 0 };
  for (let i = 1; i < f.length; i++) {
    if (s <= f[i][0]) {
      const [t0, x0, z0] = f[i - 1], [t1, x1, z1] = f[i];
      const u = t1 > t0 ? (s - t0) / (t1 - t0) : 1;
      const w = u * u * (3 - 2 * u);
      const weg = Math.hypot(x1 - x0, z1 - z0);
      return { x: x0 + (x1 - x0) * w, z: z0 + (z1 - z0) * w, tempo: t1 > t0 ? weg * 6 * u * (1 - u) / (t1 - t0) : 0 };
    }
  }
  const l = f.at(-1);
  return { x: l[1], z: l[2], tempo: 0 };
}
