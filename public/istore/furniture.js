// i-Store AR demo: items, presets, unit sizes, the packer, and realistic item models.
// Shared by /istore/size (GLB → model-viewer) and the proposal page (three.js).
// Coordinates: metres, Y up. Item models are built in local space: X = width, Z = depth (front = +Z), Y = height, centred.
(function (root) {
  const MAXFILL = 0.85;   // skip a size when the items' volume is above this share of the unit
  // i-Store's own unit types, from i-store.co.th/size-guide (backend.i-store.co.th/api/size-guide/rooms, read Dec 2026).
  // a = area as i-Store labels it (m²); w = door-side width, d = depth, h = ceiling height (m), the size guide's
  // "estimated dimension", laid out narrow-and-deep the way calcumate.i-store.co.th lists them. note = branch limits.
  const SIZES = [
    {n: 'Luggage', a: 0.5, w: 1.0, d: 0.5, h: 1.0, note: 'Silom branch only'},
    {n: 'Luggage', a: 0.72, w: 0.8, d: 0.9, h: 1.4, note: 'Sukhumvit 24 branch only'},
    {n: 'Locker', a: 1, w: 1.0, d: 1.0, h: 1.3, note: 'Silom branch only'},
    {n: 'Locker', a: 1.3, w: 1.1, d: 1.3, h: 1.3},
    {n: 'XS', a: 2.25, w: 1.5, d: 1.5, h: 2.6},
    {n: 'S', a: 3, w: 1.5, d: 2.0, h: 2.6},
    {n: 'M', a: 4.5, w: 1.5, d: 3.0, h: 2.6},
    {n: 'L', a: 6, w: 2.0, d: 3.0, h: 2.6},
    {n: 'XL', a: 9, w: 3.0, d: 3.0, h: 2.6},
    {n: 'XXL', a: 13, w: 2.5, d: 5.2, h: 2.9, note: 'Sukhumvit 71 branch only'},
    {n: 'Premium', a: 18, w: 3.0, d: 6.0, h: 3.5},
    {n: 'Garage', a: 25, w: 5.0, d: 5.0, h: 2.4}];
  const capOf = U => U.w * U.d * U.h; // unit volume (m³)
  const CATS = [
    {id: 'bed', n: 'Bedroom', c: '#6f9bd6'}, {id: 'liv', n: 'Living room', c: '#f2a65e'}, {id: 'kit', n: 'Kitchen & dining', c: '#7fbf95'},
    {id: 'off', n: 'Office & documents', c: '#a995d6'}, {id: 'box', n: 'Boxes & other', c: '#c9a27a'}];
  // s = [width, depth, height] in cm, from the item library of i-Store's calculator (calcumate.i-store.co.th) where it
  // has the item; the three marked "typical" are not in that library. up = stays upright (turns only around the
  // vertical axis). fl = floor only (the calculator's "Bottom only"). b = model builder.
  const ITEMS = [
    {id: 'mat6', c: 'bed', n: 'Queen/King mattress', s: [158, 202, 35], b: 'mattress'},
    {id: 'mat5', c: 'bed', n: 'Double mattress', s: [135, 190, 20], b: 'mattress'},
    {id: 'mat35', c: 'bed', n: 'Single mattress', s: [91, 175, 35], b: 'mattress'},
    {id: 'frame', c: 'bed', n: 'Bed base (frame)', s: [169, 207, 12], b: 'boards'},
    {id: 'ward2', c: 'bed', n: '2-door wardrobe', s: [84, 61, 200], up: 1, fl: 1, b: 'wardrobe2'},
    {id: 'ward3', c: 'bed', n: '3-door wardrobe (typical)', s: [150, 60, 200], up: 1, fl: 1, b: 'wardrobe3'},
    {id: 'dress', c: 'bed', n: 'Chest of drawers', s: [119, 40, 77], up: 1, b: 'chest'},
    {id: 'night', c: 'bed', n: 'Bedside table', s: [47, 47, 50], up: 1, b: 'bedside'},
    {id: 'sofa3', c: 'liv', n: '3-seat sofa', s: [210, 82, 76], up: 1, b: 'sofa3'},
    {id: 'sofa2', c: 'liv', n: '2-seat sofa', s: [145, 85, 82], up: 1, b: 'sofa2'},
    {id: 'arm', c: 'liv', n: 'Armchair', s: [74, 82, 80], up: 1, b: 'sofa1'},
    {id: 'coffee', c: 'liv', n: 'Coffee table', s: [99, 63, 41], up: 1, b: 'coffee'},
    {id: 'tvst', c: 'liv', n: 'TV unit', s: [150, 51, 49], up: 1, fl: 1, b: 'tvstand'},
    {id: 'tv', c: 'liv', n: 'TV', s: [88, 12, 70], up: 1, b: 'tvbox'},
    {id: 'shelf', c: 'liv', n: 'Bookshelf (large)', s: [80, 28, 202], up: 1, fl: 1, b: 'shelf'},
    {id: 'fridge', c: 'kit', n: 'Fridge', s: [71, 71, 170], up: 1, fl: 1, b: 'fridge'},
    {id: 'wash', c: 'kit', n: 'Washing machine', s: [54, 55, 80], up: 1, fl: 1, b: 'washer'},
    {id: 'micro', c: 'kit', n: 'Microwave', s: [51, 39, 30], up: 1, b: 'microwave'},
    {id: 'dtable', c: 'kit', n: 'Dining table (4-6 seats)', s: [163, 81, 62], up: 1, b: 'table'},
    {id: 'dchair', c: 'kit', n: 'Chair', s: [53, 40, 108], up: 1, b: 'chair'},
    {id: 'desk', c: 'off', n: 'Desk', s: [125, 63, 80], up: 1, b: 'desk'},
    {id: 'ochair', c: 'off', n: 'Office chair', s: [81, 72, 151], up: 1, b: 'officechair'},
    {id: 'cab', c: 'off', n: 'Filing cabinet', s: [59, 69, 132], up: 1, b: 'filing'},
    {id: 'mon', c: 'off', n: 'Monitor, boxed (typical)', s: [70, 20, 50], up: 1, b: 'monbox'},
    {id: 'doc', c: 'off', n: 'Small archive box', s: [39, 34, 27], b: 'archive'},
    {id: 'boxs', c: 'box', n: 'Small box', s: [39, 30, 26], b: 'carton'},
    {id: 'boxm', c: 'box', n: 'Medium box', s: [44, 38, 30], b: 'carton'},
    {id: 'boxl', c: 'box', n: 'Large box', s: [44, 39, 60], b: 'carton'},
    {id: 'suit', c: 'box', n: 'Suitcase', s: [45, 24, 70], b: 'suitcase'},
    {id: 'bike', c: 'box', n: 'Bicycle', s: [214, 59, 100], b: 'bike'},
    {id: 'golf', c: 'box', n: 'Golf bag', s: [24, 24, 113], b: 'golf'},
    {id: 'wine', c: 'box', n: 'Wine case, 12 bottles (typical)', s: [35, 27, 33], b: 'crate'}];
  const PRESETS = [
    {n: 'Studio condo', q: {mat5: 1, frame: 1, ward2: 1, sofa2: 1, coffee: 1, tv: 1, tvst: 1, fridge: 1, micro: 1, boxm: 8, suit: 2}},
    {n: '1-bedroom condo', q: {mat6: 1, frame: 1, ward3: 1, night: 2, sofa3: 1, coffee: 1, tv: 1, tvst: 1, fridge: 1, wash: 1, micro: 1, dtable: 1, dchair: 2, boxm: 12, boxl: 4, suit: 2}},
    {n: '2-bedroom house', q: {mat6: 1, mat35: 1, frame: 2, ward3: 1, ward2: 1, dress: 1, night: 2, sofa3: 1, arm: 1, coffee: 1, tv: 1, tvst: 1, shelf: 2, fridge: 1, wash: 1, micro: 1, dtable: 1, dchair: 4, boxm: 20, boxl: 8, suit: 3, bike: 1}},
    {n: 'Small office', q: {desk: 2, ochair: 2, cab: 2, mon: 2, doc: 30, boxl: 4}},
    {n: 'Seasonal items', q: {boxs: 6, boxm: 4, suit: 2, golf: 1, bike: 1}},
    {n: 'Wine collection', q: {wine: 20}}];
  // Materials: c = colour, a = opacity, m = metalness, r = roughness.
  const MAT = {
    edge: {c: '#F58220'},
    // the unit itself, matched to i-Store's size-guide art: blue ribbed back wall, white ribbed side wall, concrete floor, white base
    slab: {c: '#f3f4f6', r: 0.6}, concrete: {c: '#c9cdd3', r: 0.95}, cap: {c: '#fbfbfc', r: 0.5},
    wallBlue: {c: '#2d4a9c', r: 0.55}, wallBlueRib: {c: '#3654a8', r: 0.5}, wallWhite: {c: '#eef1f5', r: 0.6}, wallWhiteRib: {c: '#dce2ea', r: 0.6},
    locker: {c: '#1f4fa3', m: 0.35, r: 0.4}, lockerIn: {c: '#e9edf2', m: 0.2, r: 0.5}, lockerFloor: {c: '#c4cad2', m: 0.3, r: 0.6}, vent: {c: '#39414b', r: 0.6},
    fabric: {c: '#7c848f', r: 0.95}, cushion: {c: '#959da8', r: 0.95}, woodD: {c: '#5b4130', r: 0.7}, wood: {c: '#9a6a43', r: 0.7},
    woodL: {c: '#d6bf9b', r: 0.7}, woodL2: {c: '#e2cfae', r: 0.7}, mattress: {c: '#f6f3ec', r: 0.95}, mattressSide: {c: '#cfd8e6', r: 0.95},
    white: {c: '#e6e8ea', r: 0.5}, white2: {c: '#f4f5f6', r: 0.45}, steel: {c: '#b7bcc3', m: 0.6, r: 0.35}, chrome: {c: '#d7dbe0', m: 0.85, r: 0.2},
    dark: {c: '#2a2e35', r: 0.6}, black: {c: '#16181b', r: 0.6}, grey: {c: '#8d959e', m: 0.3, r: 0.5}, grey2: {c: '#a6adb5', m: 0.3, r: 0.5},
    glass: {c: '#5d7d96', m: 0.2, r: 0.1}, carton: {c: '#c49a69', r: 0.9}, cartonD: {c: '#a47a4c', r: 0.9}, tape: {c: '#e6d3a6', r: 0.5},
    archive: {c: '#ebe4d2', r: 0.9}, archiveD: {c: '#d9cfb6', r: 0.9}, navy: {c: '#24406b', r: 0.4}, navyD: {c: '#1a2f50', r: 0.4},
    red: {c: '#b8322a', r: 0.4}, green: {c: '#2e5a3c', r: 0.7}, greenD: {c: '#23462f', r: 0.7}, crate: {c: '#c39263', r: 0.85},
    crateD: {c: '#8f633b', r: 0.85}, crateIn: {c: '#3a2a1c', r: 0.9}, print: {c: '#1f2733', r: 0.6}, label: {c: '#f2f2f2', r: 0.6},
    b1: {c: '#a33b3b'}, b2: {c: '#2f5f8a'}, b3: {c: '#d9a441'}, b4: {c: '#3d7a57'}, b5: {c: '#6b4c8a'},
    bad: {c: '#e5484d', a: 0.28}};

  /* ---------- quaternions ---------- */
  const qAxis = (ax, deg) => { const h = deg * Math.PI / 360, s = Math.sin(h); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(h)]; };
  const qFromTo = (a, b) => {
    const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    if (d < -0.999999) return [1, 0, 0, 0];
    const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + d], l = Math.hypot(...q);
    return q.map(v => v / l);
  };
  const qFromMat = m => {
    const [[a, b, c], [d, e, f], [g, h, i]] = m, tr = a + e + i;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; return [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; }
    if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; }
    if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; }
    const s = Math.sqrt(1 + i - a - e) * 2; return [(c + g) / s, (f + h) / s, s / 4, (d - b) / s];
  };
  // Packing orientations: which local axis (0 = width X, 1 = height Y, 2 = depth Z) ends up along world X, Y, Z.
  const ORI = [[0, 1, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1], [1, 0, 2]];
  const OQ = ORI.map(o => {
    const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; o.forEach((c, r) => { m[r][c] = 1; });
    const det = m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    if (det < 0) m[2] = m[2].map(v => -v);
    return qFromMat(m);
  });

  /* ---------- packer: heightmap over a floor grid; back to front; stacks up to the ceiling ---------- */
  const volOf = it => it.s[0] * it.s[1] * it.s[2] / 1e6;
  function packOnce(order, U, lam) {
    const cell = Math.max(0.1, Math.sqrt(U.a) / 25);
    const nx = Math.floor(U.w / cell + 1e-6), nz = Math.floor(U.d / cell + 1e-6);
    const hm = new Float32Array(nx * nz), placed = [], left = [];
    for (const it of order) {
      const L = [it.s[0] / 100, it.s[2] / 100, it.s[1] / 100]; // local extents along X, Y, Z
      let best = null;
      for (const o of it.up ? [0, 1] : [0, 1, 2, 3, 4, 5]) {
        const ow = L[ORI[o][0]], oh = L[ORI[o][1]], od = L[ORI[o][2]];
        const fw = Math.ceil(ow / cell - 1e-6), fd = Math.ceil(od / cell - 1e-6);
        if (fw > nx || fd > nz || oh > U.h - 0.02) continue;
        for (let j = 0; j <= nz - fd; j++) for (let i = 0; i <= nx - fw; i++) {
          let z0 = 0;
          for (let jj = j; jj < j + fd; jj++) { const row = jj * nx; for (let ii = i; ii < i + fw; ii++) if (hm[row + ii] > z0) z0 = hm[row + ii]; }
          const top = z0 + oh; if (top > U.h - 0.02 || (it.fl && z0 > 0)) continue;
          const score = top + 0.3 * j * cell + 0.05 * i * cell + lam * ow * od; // lam: stand things on edge, like movers do
          if (!best || score < best.score) best = {score, i, j, fw, fd, z0, ow, od, oh, o};
        }
      }
      if (!best) { left.push(it); continue; }
      const b = best;
      for (let jj = b.j; jj < b.j + b.fd; jj++) for (let ii = b.i; ii < b.i + b.fw; ii++) hm[jj * nx + ii] = b.z0 + b.oh;
      placed.push({it, o: b.o, x: -U.w / 2 + (b.i + b.fw / 2) * cell, y: b.z0 + b.oh / 2, z: -U.d / 2 + (b.j + b.fd / 2) * cell, sx: b.ow, sy: b.oh, sz: b.od});
    }
    return {placed, left};
  }
  // Largest items first; after each pass, whatever was left over moves to the front of the queue and we retry.
  // Keeps the pass with the fewest leftovers (then the most volume packed).
  const packedVol = r => r.placed.reduce((s, p) => s + volOf(p.it), 0);
  function pack(list, U) {
    let best = null;
    for (const lam of [0.8, 0.3, 0]) {
      let order = [...list].sort((a, b) => volOf(b) - volOf(a));
      for (let t = 0; t < 6; t++) {
        const r = packOnce(order, U, lam);
        if (!best || r.left.length < best.left.length || (r.left.length === best.left.length && packedVol(r) > packedVol(best))) best = r;
        if (!r.left.length) return r;
        const n = new Map(); for (const it of r.left) n.set(it, (n.get(it) || 0) + 1); // copies share one object
        order = [...r.left, ...order.filter(it => { const k = n.get(it); if (!k) return true; n.set(it, k - 1); return false; })];
      }
    }
    return best;
  }
  // Smallest unit (available at every branch) that fits everything; also returns the packs it tried.
  function recommend(list) {
    const vol = list.reduce((s, it) => s + volOf(it), 0), cache = {};
    let rec = null;
    if (list.length) for (let k = 0; k < SIZES.length; k++) {
      const U = SIZES[k]; if (U.note || vol > capOf(U) * MAXFILL) continue; // branch-only units can be picked but are never recommended
      cache[k] = pack(list, U); if (!cache[k].left.length) { rec = k; break; }
    }
    return {vol, rec, cache};
  }

  /* ---------- item models (parts in local space, centred) ---------- */
  function model(it) {
    const [w, d, h] = [it.s[0] / 100, it.s[1] / 100, it.s[2] / 100], P = [];
    const B = (x, y, z, sx, sy, sz, m, q) => P.push({g: 'box', p: [x, y, z], s: [sx, sy, sz], m, q});
    const C = (x, y, z, r, len, m, q) => P.push({g: 'cyl', p: [x, y, z], s: [2 * r, len, 2 * r], m, q});
    const T = (a, b, r, m) => { const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...v); P.push({g: 'cyl', p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], s: [2 * r, L, 2 * r], m, q: qFromTo([0, 1, 0], v.map(c => c / L))}); };
    const O = (x, y, z, dia, m, q) => P.push({g: 'tor', p: [x, y, z], s: [dia, dia, dia], m, q});
    const S = (x, y, z, dia, m) => P.push({g: 'sph', p: [x, y, z], s: [dia, dia, dia], m});
    const QX = qAxis([1, 0, 0], 90), QZ = qAxis([0, 0, 1], 90);
    const legs4 = (inset, len, r, m) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(sx * (w / 2 - inset), len / 2, sz * (d / 2 - inset), r, len, m); };
    const sofa = n => {
      const leg = 0.08, armW = Math.min(0.16, w * 0.14), armH = 0.62 * h - leg, baseH = 0.22, seatT = 0.14, backD = Math.min(0.2, d * 0.25);
      legs4(0.07, leg, 0.022, 'woodD');
      B(0, leg + baseH / 2, 0, w, baseH, d, 'fabric');
      B(0, leg + (h - leg) / 2, -d / 2 + backD / 2, w, h - leg, backD, 'fabric');
      for (const sx of [-1, 1]) B(sx * (w / 2 - armW / 2), leg + armH / 2, 0, armW, armH, d, 'fabric');
      const sw = (w - 2 * armW) / n, sy = leg + baseH, cd = d - backD, bh = Math.min(0.4, h - sy - seatT - 0.03);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + armW + sw * (i + 0.5);
        B(x, sy + seatT / 2, d / 2 - cd / 2, sw - 0.012, seatT, cd - 0.01, 'cushion');
        B(x, sy + seatT + bh / 2, -d / 2 + backD + 0.06, sw - 0.02, bh, 0.12, 'cushion', qAxis([1, 0, 0], -8));
      }
    };
    const wardrobe = n => {
      const pl = 0.08, dw = w / n;
      B(0, pl / 2, -0.01, w - 0.03, pl, d - 0.05, 'woodD');
      B(0, pl + (h - pl) / 2, -0.01, w, h - pl, d - 0.02, 'woodL');
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + dw * (i + 0.5), side = i < (n - 1) / 2 ? 1 : -1;
        B(x, pl + (h - pl) / 2, d / 2 - 0.011, dw - 0.006, h - pl - 0.02, 0.02, 'woodL2');
        B(x + side * (dw / 2 - 0.05), pl + (h - pl) * 0.5, d / 2 + 0.012, 0.016, 0.3, 0.022, 'steel');
      }
    };
    const chest = (nd, legH) => {
      legs4(0.04, legH, 0.016, 'woodD');
      const bh = h - legH - 0.02, fh = bh / nd;
      B(0, legH + bh / 2, -0.005, w - 0.02, bh, d - 0.02, 'woodL');
      B(0, h - 0.01, 0, w, 0.02, d, 'wood');
      for (let i = 0; i < nd; i++) {
        const y = legH + fh * (i + 0.5);
        B(0, y, d / 2 - 0.01, w - 0.05, fh - 0.012, 0.012, 'woodL2');
        for (const kx of w > 0.6 ? [-w * 0.25, w * 0.25] : [0]) S(kx, y, d / 2 + 0.008, 0.03, 'steel');
      }
    };
    const carton = (print) => {
      B(0, h / 2, 0, w, h, d, 'carton');
      B(0, h + 0.001, 0, w + 0.002, 0.003, Math.min(0.06, d * 0.3), 'tape');
      for (const sx of [-1, 1]) B(sx * (w / 2 + 0.001), h - 0.05, 0, 0.003, 0.1, Math.min(0.06, d * 0.3), 'tape');
      B(0, h + 0.0025, 0, w - 0.01, 0.002, 0.004, 'cartonD');
      if (print) { B(0, h * 0.55, d / 2 + 0.001, w * 0.72, h * 0.52, 0.002, 'print'); B(-w * 0.28, h * 0.16, d / 2 + 0.001, w * 0.3, h * 0.08, 0.002, 'label'); }
    };
    switch (it.b) {
      case 'mattress':
        B(0, h * 0.42, 0, w, h * 0.84, d, 'mattressSide');
        B(0, h * 0.92, 0, w - 0.02, h * 0.16, d - 0.02, 'mattress');
        for (let z = -d / 2 + 0.35; z < d / 2 - 0.2; z += 0.4) B(0, h + 0.001, z, w - 0.12, 0.004, 0.012, 'mattressSide');
        for (let x = -w / 2 + 0.35; x < w / 2 - 0.2; x += 0.4) B(x, h + 0.001, 0, 0.012, 0.004, d - 0.12, 'mattressSide');
        break;
      case 'boards':
        for (let i = 0; i < 4; i++) B(0, h * (i + 0.5) / 4, 0, w - (i % 2) * 0.04, h / 4 - 0.008, d - (i % 2) * 0.03, i % 2 ? 'wood' : 'woodL');
        for (const x of [-w * 0.3, w * 0.3]) B(x, h / 2, 0, 0.04, h + 0.006, d + 0.006, 'black');
        break;
      case 'wardrobe2': wardrobe(2); break;
      case 'wardrobe3': wardrobe(3); break;
      case 'chest': chest(3, 0.1); break;
      case 'bedside': chest(2, 0.08); break;
      case 'sofa3': sofa(3); break;
      case 'sofa2': sofa(2); break;
      case 'sofa1': sofa(1); break;
      case 'coffee':
        B(0, h - 0.02, 0, w, 0.04, d, 'wood');
        legs4(0.06, h - 0.04, 0.022, 'woodD');
        B(0, 0.12, 0, w - 0.12, 0.02, d - 0.12, 'wood');
        break;
      case 'tvstand':
        legs4(0.05, 0.06, 0.015, 'black');
        B(0, 0.06 + (h - 0.06) / 2, 0, w, h - 0.06, d, 'woodD');
        for (const sx of [-1, 1]) B(sx * w / 3, 0.06 + (h - 0.06) / 2, d / 2 + 0.004, w / 3 - 0.01, h - 0.1, 0.01, 'wood');
        B(0, 0.06 + (h - 0.06) / 2, d / 2 + 0.002, w / 3 - 0.03, h - 0.13, 0.006, 'dark');
        break;
      case 'tvbox': case 'monbox': carton(true); break;
      case 'carton': carton(false); break;
      case 'shelf': {
        const t = 0.02;
        for (const sx of [-1, 1]) B(sx * (w / 2 - t / 2), h / 2, 0, t, h, d, 'wood');
        B(0, h / 2, -d / 2 + 0.005, w - 2 * t, h, 0.01, 'woodD');
        let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const n = 5, gap = (h - t) / n;
        for (let k = 0; k <= n; k++) B(0, t / 2 + k * gap, 0, w - 2 * t, t, d, 'wood');
        for (let k = 0; k < n; k++) {
          let x = -w / 2 + t + 0.01;
          while (x < w / 2 - t - 0.05) {
            const bw = 0.02 + rnd() * 0.035, bh = Math.min(gap - t - 0.03, 0.17 + rnd() * 0.1);
            B(x + bw / 2, t + k * gap + bh / 2, 0.01, bw - 0.002, bh, d - 0.06, 'b' + (1 + Math.floor(rnd() * 5)));
            x += bw; if (rnd() < 0.12) x += 0.06;
          }
        }
        break;
      }
      case 'fridge':
        B(0, h / 2, -0.02, w, h, d - 0.04, 'white');
        B(0, h * 0.835, d / 2 - 0.02, w - 0.01, h * 0.32, 0.04, 'white2');
        B(0, h * 0.335, d / 2 - 0.02, w - 0.01, h * 0.66, 0.04, 'white2');
        B(-w / 2 + 0.06, h * 0.75, d / 2 + 0.015, 0.022, 0.2, 0.03, 'steel');
        B(-w / 2 + 0.06, h * 0.52, d / 2 + 0.015, 0.022, 0.3, 0.03, 'steel');
        break;
      case 'washer':
        B(0, h / 2, 0, w, h, d, 'white');
        B(0, h - 0.06, d / 2 + 0.002, w - 0.02, 0.1, 0.006, 'grey2');
        C(w * 0.3, h - 0.06, d / 2 + 0.012, 0.025, 0.02, 'steel', QX);
        O(0, h * 0.44, d / 2 + 0.012, 0.4, 'steel');
        C(0, h * 0.44, d / 2 + 0.006, 0.17, 0.012, 'glass', QX);
        break;
      case 'microwave':
        B(0, h / 2, 0, w, h, d, 'dark');
        B(-w * 0.12, h / 2, d / 2 + 0.003, w * 0.7, h * 0.78, 0.006, 'black');
        B(w * 0.36, h / 2, d / 2 + 0.003, w * 0.2, h * 0.78, 0.006, 'steel');
        break;
      case 'table':
        B(0, h - 0.02, 0, w, 0.04, d, 'wood');
        B(0, h - 0.09, 0, w - 0.14, 0.08, d - 0.14, 'woodD');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - 0.07), (h - 0.04) / 2, sz * (d / 2 - 0.07), 0.06, h - 0.04, 0.06, 'woodD');
        break;
      case 'chair': {
        const sy = 0.45;
        B(0, sy, 0.02, w, 0.04, d - 0.04, 'wood');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - 0.03), (sy - 0.02) / 2, sz * (d / 2 - 0.04), 0.035, sy - 0.02, 0.035, 'woodD');
        for (const sx of [-1, 1]) B(sx * (w / 2 - 0.03), sy + (h - sy) / 2, -d / 2 + 0.03, 0.035, h - sy, 0.035, 'woodD');
        B(0, h - 0.05, -d / 2 + 0.03, w - 0.03, 0.09, 0.025, 'wood');
        for (const sx of [-1, 0, 1]) B(sx * w * 0.2, sy + (h - sy - 0.09) / 2, -d / 2 + 0.03, 0.03, h - sy - 0.09, 0.015, 'wood');
        break;
      }
      case 'desk':
        B(0, h - 0.0125, 0, w, 0.025, d, 'woodL');
        for (const sx of [-1, 1]) {
          const x = sx * (w / 2 - 0.05);
          for (const sz of [-1, 1]) B(x, (h - 0.025) / 2, sz * (d / 2 - 0.04), 0.04, h - 0.025, 0.04, 'black');
          B(x, 0.02, 0, 0.04, 0.04, d - 0.04, 'black');
          B(x, h - 0.045, 0, 0.04, 0.04, d - 0.04, 'black');
        }
        B(0, h - 0.2, -d / 2 + 0.03, w - 0.14, 0.25, 0.01, 'black');
        break;
      case 'officechair': {
        for (let k = 0; k < 5; k++) {
          const a = k * 2 * Math.PI / 5;
          B(Math.cos(a) * 0.15, 0.065, Math.sin(a) * 0.15, 0.3, 0.035, 0.05, 'black', qAxis([0, 1, 0], -a * 180 / Math.PI));
          S(Math.cos(a) * 0.29, 0.028, Math.sin(a) * 0.29, 0.055, 'dark');
        }
        C(0, 0.25, 0, 0.025, 0.34, 'chrome');
        B(0, 0.46, 0.03, 0.5, 0.08, 0.48, 'dark');
        B(0, h - 0.01 - 0.27, -0.24, 0.46, 0.54, 0.06, 'dark', qAxis([1, 0, 0], -8));
        for (const sx of [-1, 1]) { B(sx * 0.27, 0.6, 0.02, 0.03, 0.2, 0.04, 'black'); B(sx * 0.27, 0.71, 0.04, 0.06, 0.025, 0.24, 'black'); }
        break;
      }
      case 'filing': {
        B(0, h / 2, -0.01, w, h, d - 0.02, 'grey');
        const fh = (h - 0.04) / 4;
        for (let i = 0; i < 4; i++) {
          const y = 0.02 + fh * (i + 0.5);
          B(0, y, d / 2 - 0.01, w - 0.03, fh - 0.012, 0.012, 'grey2');
          B(0, y + fh * 0.18, d / 2 + 0.008, 0.16, 0.022, 0.02, 'chrome');
          B(0, y - fh * 0.2, d / 2 + 0.002, 0.08, 0.035, 0.004, 'label');
        }
        break;
      }
      case 'archive':
        B(0, (h - 0.02) / 2, 0, w, h - 0.02, d, 'archive');
        B(0, h - 0.035, 0, w + 0.008, 0.07, d + 0.008, 'archiveD');
        for (const sx of [-1, 1]) B(sx * (w / 2 + 0.002), h * 0.6, 0, 0.003, 0.03, 0.1, 'dark');
        B(0, h * 0.45, d / 2 + 0.001, w * 0.4, h * 0.25, 0.002, 'label');
        break;
      case 'suitcase': {
        const wh = 0.05, bh = h - wh - 0.03, my = wh + bh / 2;
        B(0, my, 0, w, bh, d, 'navy');
        B(0, my, 0, w + 0.004, bh - 0.02, 0.012, 'black');
        for (let i = -2; i <= 2; i++) B(i * w / 6, my, d / 2 + 0.001, 0.014, bh * 0.82, 0.004, 'navyD');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) C(sx * (w / 2 - 0.05), 0.025, sz * (d / 2 - 0.05), 0.025, 0.025, 'black', QZ);
        for (const sx of [-1, 1]) B(sx * 0.07, h - 0.025, -d / 4, 0.016, 0.05, 0.016, 'chrome');
        B(0, h - 0.01, -d / 4, 0.17, 0.02, 0.03, 'black');
        break;
      }
      case 'bike': {
        const r = 0.34, ax = 0.51;
        for (const x of [-ax, ax]) {
          O(x, r, 0, 2 * r, 'black', null);
          O(x, r, 0, 2 * r - 0.05, 'chrome');
          C(x, r, 0, 0.03, 0.1, 'steel', QX);
          for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; T([x, r, 0], [x + Math.cos(a) * (r - 0.04), r + Math.sin(a) * (r - 0.04), 0], 0.0025, 'chrome'); }
        }
        const A = [-ax, r, 0], BB = [-0.05, 0.3, 0], S0 = [-0.2, 0.8, 0], Ht = [0.32, 0.84, 0], Hb = [0.36, 0.7, 0], F = [ax, r, 0];
        T(BB, S0, 0.02, 'red'); T(S0, Ht, 0.02, 'red'); T(BB, Hb, 0.024, 'red'); T(Ht, Hb, 0.025, 'red');
        for (const z of [-0.04, 0.04]) { T([A[0], A[1], z], [BB[0], BB[1], z * 0.5], 0.011, 'red'); T([A[0], A[1], z], [S0[0], S0[1] - 0.02, z * 0.4], 0.011, 'red'); T([Hb[0], Hb[1], z * 0.6], [F[0], F[1], z], 0.012, 'chrome'); }
        T(Ht, [0.3, 0.93, 0], 0.015, 'chrome');
        T([0.3, 0.93, -0.27], [0.3, 0.93, 0.27], 0.012, 'black');
        T(S0, [-0.23, 0.9, 0], 0.013, 'chrome');
        B(-0.22, 0.925, 0, 0.26, 0.05, 0.13, 'black');
        C(BB[0], BB[1], 0.05, 0.09, 0.012, 'dark', QX);
        for (const z of [-0.12, 0.12]) B(BB[0] + (z > 0 ? 0.13 : -0.13), BB[1] + (z > 0 ? -0.08 : 0.08), z, 0.09, 0.02, 0.06, 'black');
        break;
      }
      case 'golf': {
        C(0, 0.03, 0, 0.155, 0.06, 'black');
        C(0, 0.06 + 0.43, 0, 0.15, 0.86, 'green');
        B(0, 0.42, 0.15, 0.14, 0.42, 0.06, 'greenD');
        C(0, 0.95, 0, 0.16, 0.1, 'black');
        T([0.15, 0.25, 0], [0.15, 0.85, 0], 0.012, 'black');
        let k = 0;
        for (const [x, z] of [[-0.07, -0.05], [0, -0.07], [0.07, -0.04], [-0.06, 0.04], [0.02, 0.03], [0.08, 0.06]]) {
          C(x, 1.06, z, 0.007, 0.22, 'chrome');
          S(x, h - 0.05, z, 0.1, 'b' + (1 + (k++ % 5)));
        }
        break;
      }
      case 'crate': {
        B(0, h / 2, 0, w - 0.03, h - 0.03, d - 0.03, 'crateIn');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * (w / 2 - 0.012), h / 2, sz * (d / 2 - 0.012), 0.024, h, 0.024, 'crateD');
        for (const y of [0.05, 0.165, 0.28]) {
          for (const sz of [-1, 1]) B(0, y * h / 0.33, sz * (d / 2 - 0.008), w - 0.004, 0.085, 0.016, 'crate');
          for (const sx of [-1, 1]) B(sx * (w / 2 - 0.008), y * h / 0.33, 0, 0.016, 0.085, d - 0.03, 'crate');
        }
        for (const z of [-d / 3, 0, d / 3]) B(0, h - 0.008, z, w, 0.016, d / 3 - 0.01, 'crate');
        B(0, h * 0.5, d / 2 + 0.001, w * 0.45, 0.05, 0.002, 'crateIn');
        break;
      }
      default: B(0, h / 2, 0, w, h, d, 'carton');
    }
    for (const p of P) p.p[1] -= h / 2;
    return P;
  }

  /* ---------- whole scene: the unit + every placed item ---------- */
  // Rooms (XS and up): cutaway walk-in unit in the style of i-Store's size-guide art. Front and left are cut away so you can see in;
  // thin orange lines on the open edges mark the ceiling height. Luggage / Locker units: a steel locker with its door open.
  const isLocker = U => U.h < 2;
  function unitParts(U) {
    const P = [], w = U.w, d = U.d, H = U.h;
    const B = (x, y, z, sx, sy, sz, m, q) => P.push({g: 'box', p: [x, y, z], s: [sx, sy, sz], m, q});
    const C = (x, y, z, r, len, m) => P.push({g: 'cyl', p: [x, y, z], s: [2 * r, len, 2 * r], m});
    const ribs = (along, len, fixed, inward, m) => { // vertical ribs on a wall's inner face; along = 'x' (back wall) or 'z' (side wall)
      const n = Math.max(2, Math.round(len / 0.16)), step = len / n;
      for (let k = 0; k < n; k++) {
        const c = -len / 2 + (k + 0.5) * step;
        if (along === 'x') B(c, H / 2, fixed + inward * 0.007, 0.05, H, 0.014, m); else B(fixed + inward * 0.007, H / 2, c, 0.014, H, 0.05, m);
      }
    };
    if (!isLocker(U)) {
      const T = 0.07, L = 0.08; // wall thickness, white base lip
      B((T) / 2, -0.04, -T / 2, w + T + 2 * L, 0.07, d + T + 2 * L, 'slab');          // white base slab
      B(0, -0.004, 0, w, 0.008, d, 'concrete');                                      // concrete floor
      B(T / 2, H / 2, -d / 2 - T / 2, w + T, H, T, 'wallBlue');                        // back wall
      ribs('x', w, -d / 2, 1, 'wallBlueRib');
      B(w / 2 + T / 2, H / 2, 0, T, H, d, 'wallWhite');                                // right wall
      ribs('z', d, w / 2, -1, 'wallWhiteRib');
      B(T / 2, H + 0.02, -d / 2 - T / 2, w + T + 0.02, 0.04, T + 0.02, 'cap');         // rounded white caps
      B(w / 2 + T / 2, H + 0.02, 0, T + 0.02, 0.04, d + T, 'cap');
      C(-w / 2, H / 2 + 0.01, -d / 2 - T / 2, T / 2 + 0.01, H + 0.06, 'cap');
      C(w / 2 + T / 2, H / 2 + 0.01, d / 2, T / 2 + 0.01, H + 0.06, 'cap');
      const t = 0.014; // ceiling-height guide on the open sides
      B(0, H, d / 2, w, t, t, 'edge'); B(-w / 2, H, 0, t, t, d, 'edge'); B(-w / 2, H / 2, d / 2, t, H, t, 'edge');
      return P;
    }
    // steel locker: back + right panels, floor plate, top frame, door open on a right-hand hinge
    const T = 0.025, F = 0.035;
    B(T / 2, -T / 2, 0, w + T, T, d + 0.02, 'locker');                               // floor plate
    B(T / 2, H / 2, -d / 2 - T / 2, w + T, H, T, 'locker');                          // back panel
    B(w / 2 + T / 2, H / 2, 0, T, H, d, 'locker');                                   // right panel
    B(0, H / 2, -d / 2 + 0.002, w, H, 0.004, 'lockerIn');                            // light inner lining
    B(w / 2 - 0.002, H / 2, 0, 0.004, H, d, 'lockerIn');
    B(0, 0.002, 0, w - 0.01, 0.004, d - 0.01, 'lockerFloor');                       // inner floor
    B(T / 2, H + F / 2, d / 2 - F / 2, w + T, F, F, 'locker');                         // top frame
    B(-w / 2 + F / 2, H + F / 2, -T / 2, F, F, d + T, 'locker');
    B(T / 2, H + F / 2, -d / 2 - T / 2, w + T, F, T + 0.002, 'locker');
    B(w / 2 + T / 2, H + F / 2, 0, T + 0.002, F, d, 'locker');
    B(-w / 2 + F / 2, H / 2, d / 2 - F / 2, F, H + F, F, 'locker');                    // front-left post
    B(w / 2 - F / 2 + T, H / 2, d / 2 - F / 2, F, H + F, F, 'locker');                 // hinge-side stile
    // door: hinge at the front-right edge, swung open 115 degrees
    const ang = 115, a = ang * Math.PI / 180, hx = w / 2 + T, hz = d / 2 + 0.01, q = qAxis([0, 1, 0], ang);
    const dw = w + T - 0.01, dh = H + F - 0.01;
    const D = (lx, ly, lz, sx, sy, sz, m) => { // door-local (x from the hinge, toward the closed door's left; z out of its face)
      const x = -lx, rx = x * Math.cos(a) + lz * Math.sin(a), rz = -x * Math.sin(a) + lz * Math.cos(a);
      B(hx + rx, ly, hz + rz, sx, sy, sz, m, q);
    };
    D(dw / 2, dh / 2, 0, dw, dh, 0.018, 'locker');                                   // door leaf
    for (let k = 0; k < 4; k++) D(dw / 2, dh - 0.12 - k * 0.035, 0.0095, dw * 0.45, 0.012, 0.002, 'vent'); // vents
    D(dw - 0.08, dh * 0.55, 0.02, 0.025, 0.14, 0.02, 'chrome');                      // handle
    D(dw - 0.08, dh * 0.55 + 0.11, 0.012, 0.03, 0.03, 0.006, 'vent');                // lock
    D(dw / 2, dh - 0.32, 0.0105, 0.12, 0.05, 0.002, 'label');                         // number plate
    for (const y of [0.12, dh - 0.12]) D(0.01, y, 0, 0.02, 0.08, 0.03, 'chrome');     // hinges
    return P;
  }
  function describe(U, r) {
    const ext = isLocker(U) ? {x: U.w / 2 + 0.45 * U.w, z: U.d / 2 + 0.95 * U.w} : {x: U.w / 2 + 0.15, z: U.d / 2 + 0.1};
    const nodes = [{p: [0, 0, 0], q: [0, 0, 0, 1], parts: unitParts(U), unit: true, ext}];
    for (const pl of r.placed) nodes.push({p: [pl.x, pl.y, pl.z], q: OQ[pl.o], parts: model(pl.it)});
    // items that do not fit: upright, in a red glass box, lined up in front of the open side
    let lx = -U.w / 2, lz = U.d / 2 + 0.4 + (isLocker(U) ? U.w : 0), rowD = 0; // clear of an open locker door
    const rowW = Math.max(U.w, 2.5);
    for (const it of r.left) {
      const [a, b, c] = [it.s[0] / 100, it.s[1] / 100, it.s[2] / 100], turn = b > a, sw = Math.max(a, b), sd = Math.min(a, b);
      if (lx + sw > -U.w / 2 + rowW && lx > -U.w / 2) { lx = -U.w / 2; lz += rowD + 0.15; rowD = 0; }
      const parts = model(it); parts.push({g: 'box', p: [0, 0, 0], s: [a + 0.04, c + 0.04, b + 0.04], m: 'bad'});
      nodes.push({p: [lx + sw / 2, c / 2, lz + sd / 2], q: turn ? OQ[1] : [0, 0, 0, 1], parts, bad: true});
      lx += sw + 0.1; rowD = Math.max(rowD, sd);
    }
    return nodes;
  }

  /* ---------- unit-size geometries (box, cylinder along Y, torus in the XY plane, sphere) ---------- */
  function geometry(kind) {
    const P = [], N = [], I = [];
    if (kind === 'box') {
      for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
        const u = (ax + 1) % 3, v = (ax + 2) % 3, b = P.length / 3;
        for (const [a, c] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
          const p = [0, 0, 0]; p[ax] = 0.5 * sg; p[u] = a * sg; p[v] = c; P.push(...p);
          const n = [0, 0, 0]; n[ax] = sg; N.push(...n);
        }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    } else if (kind === 'cyl') {
      const n = 20;
      for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); P.push(0.5 * c, -0.5, 0.5 * s, 0.5 * c, 0.5, 0.5 * s); N.push(c, 0, s, c, 0, s); }
      for (let i = 0; i < n; i++) { const a = 2 * i; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      for (const y of [-0.5, 0.5]) {
        const b = P.length / 3; P.push(0, y, 0); N.push(0, Math.sign(y), 0);
        for (let i = 0; i <= n; i++) { const a = i / n * 2 * Math.PI; P.push(0.5 * Math.cos(a), y, 0.5 * Math.sin(a)); N.push(0, Math.sign(y), 0); }
        for (let i = 0; i < n; i++) I.push(b, b + 1 + i, b + 2 + i);
      }
    } else if (kind === 'tor') {
      const R = 0.45, r = 0.05, nu = 32, nv = 10;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
        const u = i / nu * 2 * Math.PI, v = j / nv * 2 * Math.PI, cu = Math.cos(u), su = Math.sin(u), cv = Math.cos(v), sv = Math.sin(v);
        P.push((R + r * cv) * cu, (R + r * cv) * su, r * sv); N.push(cv * cu, cv * su, sv);
      }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    } else {
      const nu = 16, nv = 12;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const v = j / nv * Math.PI, u = i / nu * 2 * Math.PI, x = Math.sin(v) * Math.cos(u), y = Math.cos(v), z = Math.sin(v) * Math.sin(u);
        P.push(0.5 * x, 0.5 * y, 0.5 * z); N.push(x, y, z);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    return {P, N, I};
  }

  root.IStoreSim = {MAXFILL, SIZES, capOf, isLocker, CATS, ITEMS, PRESETS, MAT, volOf, pack, recommend, model, describe, geometry, qAxis};
})(typeof window !== 'undefined' ? window : globalThis);
