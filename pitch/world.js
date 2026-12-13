// The garden at the festival, seen in axonometry: the real garden of the site (its stones, their places,
// whether they sing) drawn as a model on a table, with people who walk in, touch the stones, carry them,
// let it rain, wake the pond, watch, and leave. They play the real garden through window.askaGarden
// (hold, letGo, move, rain, ocean), so what is heard is what is seen. Clicking a stone in the model plays
// it too, and a stone can be dragged across the sand.
// Flat colours and hairlines, as the rest of the site: no shading, no glow (Francesco, 13.12.2026).
(() => {
  const SIDE = 12;                                     // the garden is about 12 x 12 metres
  const C = { milk: '#faf7f5', sand: '#f1ebee', rake: 'rgba(109,93,124,.13)', edgeTop: '#e9e1e6', edgeSide: '#ddd3db',
    ink: '#6d5d7c', haze: '#85779a', stone: '#5e4f6c', stoneTop: '#75668a', gold: '#b89b4a', pond: '#cdbfe0', pondLine: '#8d7ba8',
    line: 'rgba(109,93,124,.5)' };
  const CLOTHES = ['#6d5d7c', '#8a7d9c', '#a99bb8', '#5e5470', '#b6a6a0', '#7f7488', '#c2b39a', '#93889f'];

  let cv, g2, G = null, W = 0, H = 0, dpr = 1, on = false, t0 = 0, last = 0;
  let yaw = 0.7, tilt = 0.66, s = 30, cx = 0, cy = 0, s0 = 30, cy0 = 0, phone = false;
  const people = [], rings = [], drops = [], watchers = [];
  let nextIn = 0, mode = 'people';
  // three views of the same model (Francesco, 13.12.2026): the people, the structure seen from outside, the sound.
  // each is a place for the camera; the camera eases from one to the next
  const VIEWS = { people: { tilt: 0.66, zoom: 1, spin: 0 }, structure: { tilt: 0.3, zoom: 0.86, spin: 0.09 }, sound: { tilt: 0.98, zoom: 0.8, spin: 0 } };
  const cam = { tilt: 0.66, zoom: 1, spin: 0 }, fade = { people: 1, structure: 0, sound: 0 };
  const ringClock = {};               // when each singing stone sends its next ring

  // ---------------------------------------------------------------- projection (orthographic, a model on a table)
  function P(x, y, z) {
    const c = Math.cos(yaw), si = Math.sin(yaw);
    const x1 = x * c - z * si, z1 = x * si + z * c;
    const y2 = y * Math.cos(tilt) + z1 * Math.sin(tilt), d = z1 * Math.cos(tilt) - y * Math.sin(tilt);
    return [cx + s * x1, cy - s * y2, d];
  }
  function ground(X, Y) {                              // the point of the sand under the screen point
    const x1 = (X - cx) / s, z1 = (cy - Y) / (s * Math.sin(tilt));
    const c = Math.cos(yaw), si = Math.sin(yaw);
    return [x1 * c + z1 * si, -x1 * si + z1 * c];
  }

  // ---------------------------------------------------------------- the garden, read from the real one
  const toW = (px, py) => { const [w, h] = G.size(); return [(px / w - 0.5) * SIDE, (py / h - 0.5) * SIDE]; };
  const toF = (x, z) => [x / SIDE + 0.5, z / SIDE + 0.5];
  function stones() {
    if (!G) return [];
    const [w, h] = G.size(), u = Math.min(w, h) / 2;
    return G.stones.map((b, i) => b.off ? null : { i, b, x: (b.px / w - 0.5) * SIDE, z: (b.py / h - 0.5) * SIDE,
      r: Math.max(0.28, (b.rock / u) * SIDE * 0.42), held: !!b.held }).filter(Boolean);
  }
  function chainAt() { const [x, z] = toW(G.chain.px, G.chain.py); return { x, z }; }
  function pondAt() {                                   // the pond sits at the edge of the page: here it comes in from the edge
    const [x, z] = toW(G.oceanState.px, G.oceanState.py), [w, h] = G.size(), u = Math.min(w, h) / 2;
    const R = G.oceanState.R ? (G.oceanState.R / u) * SIDE * 0.4 : 1.5;
    return { x: Math.min(x, SIDE / 2 - R * 0.55), z, R };
  }
  const heldCount = () => G ? G.stones.filter(b => b.held && !b.off).length : 0;

  // ---------------------------------------------------------------- the speakers (a proposal: 16 in the edge, 4 overhead, 4 subs)
  const SPK = [];
  { const E = SIDE / 2 + 0.35;
    for (let k = 0; k < 16; k++) { const side = k >> 2, t = ((k & 3) + 0.5) / 4 * 2 - 1;      // four per side, evenly
      const [x, z] = [[t * E, -E], [E, t * E], [-t * E, E], [-E, -t * E]][side]; SPK.push({ x, z, y: 0.2, kind: 'edge', lv: 0 }); }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => SPK.push({ x: a * (E - 0.6), z: b * (E - 0.6), y: 3.4, kind: 'high', lv: 0 }));
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => SPK.push({ x: a * (E + 0.7), z: b * (E + 0.7), y: 0, kind: 'sub', lv: 0 })); }
  // each sound is an object at its place in the garden; it is heard from the speakers nearest to it,
  // more from the nearest (here: the three nearest in the edge, and the high ones a little)
  function feeds(x, z, y = 0.3) {
    const d = SPK.map((sp, k) => ({ k, d: Math.hypot(sp.x - x, sp.z - z, (sp.y - y) * 0.6) })).filter(o => SPK[o.k].kind !== 'sub');
    d.sort((a, b) => a.d - b.d);
    const near = d.slice(0, 3), w = near.map(o => 1 / Math.max(0.6, o.d) ** 2), sum = w.reduce((a, b) => a + b, 0);
    return near.map((o, j) => ({ k: o.k, w: w[j] / sum }));
  }
  function sources() {                                   // everything that is sounding right now, as objects
    const out = [];
    if (!G) return out;
    for (const o of stones()) if (o.held) out.push({ x: o.x, z: o.z, y: 0.3 });
    if (G.chain.on) { const c = chainAt(); out.push({ x: c.x, z: c.z, y: 1.6 }); }
    if (G.oceanState.on) { const pd = pondAt(); out.push({ x: pd.x, z: pd.z, y: 0.1 }); }
    return out;
  }
  function drawSpeakers(now, y0, front) {
    const src = sources(), lvl = SPK.map(() => 0);
    src.forEach(o => feeds(o.x, o.z, o.y).forEach(f => { lvl[f.k] += f.w; }));
    SPK.forEach((sp, k) => { sp.lv += (Math.min(1, lvl[k]) - sp.lv) * 0.08; });
    if (mode === 'sound' && !front) {                    // the lines: from each sound to the speakers that carry it
      src.forEach(o => feeds(o.x, o.z, o.y).forEach(f => {
        const sp = SPK[f.k], [X0, Y0] = P(o.x, y0 + o.y, o.z), [X1, Y1] = P(sp.x, sp.y + 0.3, sp.z);
        g2.globalAlpha = 0.25 + 0.6 * f.w; g2.strokeStyle = C.gold; g2.lineWidth = 0.6 + 1.6 * f.w;
        g2.setLineDash([3, 4]); g2.lineDashOffset = -now * 18; g2.beginPath(); g2.moveTo(X0, Y0); g2.lineTo(X1, Y1); g2.stroke(); g2.setLineDash([]);
      }));
      g2.globalAlpha = 1;
    }
  }
  function drawSpeaker(sp) {
    const lit = mode === 'sound' ? sp.lv : 0, fill = lit > 0.05 ? mix(C.ink, C.gold, Math.min(1, lit * 1.6)) : C.ink;
    if (sp.kind === 'high') {                            // on a thin pole, angled down into the garden
      const [Xb, Yb] = P(sp.x, 0, sp.z), [Xt, Yt] = P(sp.x, sp.y, sp.z);
      g2.strokeStyle = C.line; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(Xb, Yb); g2.lineTo(Xt, Yt); g2.stroke();
      box(sp.x, sp.y - 0.1, sp.z, 0.15, 0.22, fill);
    } else if (sp.kind === 'sub') box(sp.x, 0, sp.z, 0.28, 0.34, mode === 'sound' ? C.haze : C.edgeSide);
    else box(sp.x, 0.08, sp.z, 0.16, 0.2, fill);
  }
  function box(x, y, z, r, h, fill) {
    const b = [[-r, -r], [r, -r], [r, r], [-r, r]];
    const lo = b.map(([a, c]) => P(x + a, y, z + c)), hi = b.map(([a, c]) => P(x + a, y + h, z + c));
    poly(hull(lo.concat(hi)), fill); poly(hi, fill === C.edgeSide ? C.edgeTop : 'rgba(250,247,245,.22)');
  }
  function mix(a, b, t) { const p = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)), A = p(a), B = p(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

  // ---------------------------------------------------------------- people
  const rnd = (a, b) => a + Math.random() * (b - a);
  function gate() {                                     // people come in from any side, across the low edge
    const side = Math.floor(Math.random() * 4), t = rnd(-4.5, 4.5), o = SIDE / 2 + 2.6;
    return [[t, -o], [o, t], [t, o], [-o, t]][side];
  }
  function spawn() {
    const [x, z] = gate();
    people.push({ x, z, tx: x, tz: z, state: 'in', wait: 0, plan: [], col: CLOTHES[Math.floor(Math.random() * CLOTHES.length)],
      h: rnd(1.55, 1.85), phase: Math.random() * 6, speed: rnd(0.75, 1.05), carry: null, kid: Math.random() < 0.15 });
    const p = people[people.length - 1];
    if (p.kid) { p.h = rnd(1.05, 1.25); p.speed *= 1.25; }
    planFor(p);
  }
  function planFor(p) {
    // a visit: two to four things, then out. each thing = walk somewhere, then do it
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const r = Math.random();
      if (r < 0.5) p.plan.push({ what: 'touch' });
      else if (r < 0.78) p.plan.push({ what: 'carry' });
      else if (r < 0.9) p.plan.push({ what: 'rain' });
      else p.plan.push({ what: 'pond' });
    }
    if (Math.random() < 0.5) p.plan.push({ what: 'stand' });
    p.plan.push({ what: 'out' });
  }
  function next(p) {
    const a = p.plan.shift();
    if (!a) { p.gone = true; return; }
    p.act = a;
    const st = stones();
    if (a.what === 'touch' || a.what === 'carry') {
      // most go to a stone nobody else is busy with; a quiet garden draws them to a silent stone
      const free = st.filter(o => !people.some(q => q !== p && q.act && q.act.stone === o.i));
      const want = heldCount() >= 4 ? free.filter(o => o.held) : heldCount() < 2 ? free.filter(o => !o.held) : free;
      const o = (want.length ? want : free)[Math.floor(Math.random() * (want.length || free.length))];
      if (!o) return next(p);
      a.stone = o.i;
      const ang = Math.atan2(p.z - o.z, p.x - o.x) + rnd(-0.6, 0.6);
      p.tx = o.x + Math.cos(ang) * (o.r + 0.45); p.tz = o.z + Math.sin(ang) * (o.r + 0.45);
    } else if (a.what === 'rain') { const c = chainAt(); p.tx = c.x + 0.7; p.tz = c.z + 0.5; }
    else if (a.what === 'pond') { const d = pondAt(); p.tx = d.x - d.R - 0.4; p.tz = d.z + rnd(-0.6, 0.6); }
    else if (a.what === 'stand') { p.tx = rnd(-4, 4); p.tz = rnd(-4, 4); }
    else { const [x, z] = gate(); p.tx = x; p.tz = z; }
    p.state = 'walk';
  }
  function act(p, now) {
    const a = p.act;
    if (a.what === 'touch') {
      const b = G.stones[a.stone];
      if (b.held) G.letGo(a.stone); else if (heldCount() < 5) G.hold(a.stone);
      p.state = 'pause'; p.wait = now + rnd(1.6, 3.2); p.reach = now + 0.7;
    } else if (a.what === 'carry') {
      const b = G.stones[a.stone];
      if (!b.held && heldCount() < 5) G.hold(a.stone);
      // carry it two or three metres, mostly toward the far or the near side, so its voice goes up or down
      const st = stones().find(o => o.i === a.stone);
      const dz = (Math.random() < 0.5 ? -1 : 1) * rnd(1.6, 3.2), dx = rnd(-1.4, 1.4);
      p.carry = { i: a.stone, ox: p.x - st.x, oz: p.z - st.z, sx: st.x, sz: st.z,
        ex: Math.max(-5, Math.min(5, st.x + dx)), ez: Math.max(-5, Math.min(5, st.z + dz)), t: 0, len: rnd(3.5, 6) };
      p.state = 'carry';
    } else if (a.what === 'rain') { G.rain(); p.state = 'pause'; p.wait = now + rnd(3, 6); p.reach = now + 0.7; }
    else if (a.what === 'pond') { G.ocean(!G.oceanState.on); p.state = 'pause'; p.wait = now + rnd(3, 6); p.reach = now + 0.7; }
    else if (a.what === 'stand') { p.state = 'pause'; p.wait = now + rnd(6, 12); }
    else { p.gone = true; }
  }
  function stepPeople(now, dt) {
    if (now > nextIn && people.length < 6) { spawn(); nextIn = now + (people.length < 3 ? rnd(2, 4) : rnd(6, 11)); }
    for (const p of people) {
      if (p.state === 'in') next(p);
      if (p.state === 'walk') {
        const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
        if (d < 0.05) act(p, now);
        else { const v = Math.min(d, p.speed * dt); p.x += dx / d * v; p.z += dz / d * v; p.phase += dt * 7; }
      } else if (p.state === 'carry') {
        const c = p.carry; c.t += dt / c.len;
        const e = c.t < 1 ? 0.5 - 0.5 * Math.cos(Math.PI * c.t) : 1;
        const x = c.sx + (c.ex - c.sx) * e, z = c.sz + (c.ez - c.sz) * e;
        const [fx, fy] = toF(x, z); G.move(c.i, fx, fy);
        p.x = x + c.ox; p.z = z + c.oz; p.phase += dt * 4;
        if (c.t >= 1) { p.carry = null; p.state = 'pause'; p.wait = now + rnd(1.5, 3); }
      } else if (p.state === 'pause' && now > p.wait) next(p);
    }
    for (let k = people.length - 1; k >= 0; k--) if (people[k].gone) people.splice(k, 1);
  }

  // ---------------------------------------------------------------- drawing
  function poly(pts, fill, stroke, lw) {
    g2.beginPath(); pts.forEach(([X, Y], k) => k ? g2.lineTo(X, Y) : g2.moveTo(X, Y)); g2.closePath();
    if (fill) { g2.fillStyle = fill; g2.fill(); }
    if (stroke) { g2.strokeStyle = stroke; g2.lineWidth = lw || 1; g2.stroke(); }
  }
  const ringPts = (x, z, r, y = 0, n = 48, rz = r) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return P(x + Math.cos(a) * r, y, z + Math.sin(a) * rz); });
  function hull(pts) {                                  // the outline of a stone seen from here
    const q = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of q.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function drawGarden(now) {
    const h = SIDE / 2, e = 0.32, E = h + 0.35;
    // the low wooden edge, then the sand inside it
    const corners = [[-E, -E], [E, -E], [E, E], [-E, E]];
    const sides = [[0, 1], [1, 2], [2, 3], [3, 0]].map(([a, b]) => {
      const A = corners[a], B = corners[b];
      return { pts: [P(A[0], 0, A[1]), P(B[0], 0, B[1]), P(B[0], e, B[1]), P(A[0], e, A[1])], d: P((A[0] + B[0]) / 2, 0, (A[1] + B[1]) / 2)[2] };
    }).sort((a, b) => b.d - a.d);
    sides.slice(0, 2).forEach(sd => poly(sd.pts, C.edgeSide, C.line, 0.8));
    poly(corners.map(([x, z]) => P(x, e, z)), C.edgeTop, C.line, 0.8);
    poly([[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, z]) => P(x, e * 0.5, z)), C.sand, C.line, 0.8);
    sides.slice(2).forEach(sd => poly(sd.pts, C.edgeSide, C.line, 0.8));
    // raked lines, bending round each stone as in a real karesansui
    const st = stones();
    g2.strokeStyle = C.rake; g2.lineWidth = 1;
    for (let z = -h + 0.4; z < h; z += 0.42) {
      g2.beginPath();
      for (let x = -h + 0.1, k = 0; x <= h - 0.1; x += 0.2, k++) {
        let zz = z;
        for (const o of st) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), R = o.r + 0.9; if (d < R) zz += (dz >= 0 ? 1 : -1) * (R - d) * 0.55; }
        const [X, Y] = P(x, e * 0.5, zz); k ? g2.lineTo(X, Y) : g2.moveTo(X, Y);
      }
      g2.stroke();
    }
    return { st, y0: e * 0.5 };
  }
  function drawRings(now, y0) {
    for (let k = rings.length - 1; k >= 0; k--) {
      const r = rings[k], a = (now - r.t) / r.life;
      if (a >= 1) { rings.splice(k, 1); continue; }
      g2.globalAlpha = (1 - a) * 0.55;
      poly(ringPts(r.x, r.z, r.r0 + a * r.grow, y0, 64), null, C.ink, 0.8);
    }
    g2.globalAlpha = 1;
  }
  function drawThings(now, ctx0) {
    const { st, y0 } = ctx0, items = [];
    for (const o of st) items.push({ d: P(o.x, 0, o.z)[2], draw: () => drawStone(o, y0) });
    if (G) {
      const c = chainAt(); items.push({ d: P(c.x, 0, c.z)[2], draw: () => drawChain(c, y0, now) });
      const pd = pondAt(); items.push({ d: P(pd.x, 0, pd.z)[2] + 100, draw: () => drawPond(pd, y0, now) });
    }
    for (const p of people) items.push({ d: P(p.x, 0, p.z)[2], draw: () => drawPerson(p, now) });
    for (const w of watchers) items.push({ d: P(w.x, 0, w.z)[2], draw: () => drawPerson(w, now) });
    for (const sp of SPK) items.push({ d: P(sp.x, 0, sp.z)[2], draw: () => drawSpeaker(sp) });
    items.sort((a, b) => b.d - a.d).forEach(it => it.draw());
  }
  function drawStone(o, y0) {
    const hgt = o.r * 0.62, base = ringPts(o.x, o.z, o.r, y0, 40, o.r * 0.82), top = ringPts(o.x, o.z, o.r * 0.58, y0 + hgt, 40, o.r * 0.5);
    poly(hull(base.concat(top)), C.stone);
    poly(top, C.stoneTop);
    if (o.held) poly(base, null, C.gold, 1.4);
  }
  function drawChain(c, y0, now) {
    const b0 = ringPts(c.x, c.z, 0.42, y0, 32), b1 = ringPts(c.x, c.z, 0.42, y0 + 0.34, 32);
    poly(hull(b0.concat(b1)), C.edgeSide, C.line, 0.8); poly(b1, C.pond, C.line, 0.8);
    const [X0, Y0] = P(c.x, y0 + 3.2, c.z), [X1, Y1] = P(c.x, y0 + 0.5, c.z);
    g2.strokeStyle = C.gold; g2.lineWidth = 1.2; g2.beginPath(); g2.moveTo(X0, Y0); g2.lineTo(X1, Y1); g2.stroke();
    for (let k = 0; k < 9; k++) { const [X, Y] = P(c.x, y0 + 0.6 + k * 0.32, c.z); g2.beginPath(); g2.arc(X, Y, 1.6, 0, 7); g2.fillStyle = C.gold; g2.fill(); }
    if (G && G.chain.on && Math.random() < 0.12) drops.push({ x: c.x, z: c.z, t: now });
    for (let k = drops.length - 1; k >= 0; k--) {
      const d = drops[k], a = (now - d.t) / 0.9; if (a >= 1) { drops.splice(k, 1); continue; }
      const [X, Y] = P(d.x, y0 + 0.5 + 2.6 * (1 - a), d.z); g2.beginPath(); g2.arc(X, Y, 1.3, 0, 7); g2.fillStyle = C.ink; g2.fill();
    }
  }
  function drawPond(pd, y0, now) {
    const pts = Array.from({ length: 56 }, (_, k) => { const a = k / 56 * Math.PI * 2, w = 1 + 0.12 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 5);
      return [pd.x + Math.cos(a) * pd.R * w, pd.z + Math.sin(a) * pd.R * 0.85 * w]; }).filter(([x]) => x < SIDE / 2);
    pts.push([SIDE / 2, pts[pts.length - 1][1]], [SIDE / 2, pts[0][1]]);
    poly(pts.map(([x, z]) => P(x, y0 + 0.01, z)), C.pond, C.pondLine, 0.8);
    if (G && G.oceanState.on) {                         // the tide: slow rings that cross the water
      const a = (now * 0.25) % 1;
      g2.save(); g2.beginPath(); pts.forEach(([x, z], k) => { const [X, Y] = P(x, y0, z); k ? g2.lineTo(X, Y) : g2.moveTo(X, Y); }); g2.clip();
      for (let k = 0; k < 3; k++) { const q = (a + k / 3) % 1; g2.globalAlpha = (1 - q) * 0.5; poly(ringPts(pd.x + pd.R * 0.5, pd.z, q * pd.R * 1.6, y0 + 0.02, 48), null, C.milk, 1); }
      g2.restore(); g2.globalAlpha = 1;
    }
    [[0.35, -0.25, 0.16], [0.1, 0.35, 0.11], [0.55, 0.3, 0.09]].forEach(([u, v, r]) => {
      const x = pd.x + u * pd.R, z = pd.z + v * pd.R; if (x < SIDE / 2 - 0.1) poly(ringPts(x, z, r, y0 + 0.03, 20, r * 0.8), C.stoneTop);
    });
  }
  function drawPerson(p, now) {
    const bob = p.state === 'walk' ? Math.abs(Math.sin(p.phase)) * 0.04 : 0;
    const [Xf, Yf] = P(p.x, 0.16 + bob, p.z), [Xh, Yh] = P(p.x, 0.16 + p.h * 0.86 + bob, p.z);
    const w = s * 0.34 * (p.kid ? 0.8 : 1);
    // legs as one stroke that opens while walking, a body, a head: flat, like figures in an architect's model
    const step = p.state === 'walk' ? Math.sin(p.phase) * w * 0.35 : 0;
    const Yhip = Yf + (Yh - Yf) * 0.45;
    g2.strokeStyle = p.col; g2.lineCap = 'round'; g2.lineWidth = w * 0.3;
    g2.beginPath(); g2.moveTo(Xf + step, Yf); g2.lineTo(Xf, Yhip); g2.lineTo(Xf - step, Yf); g2.stroke();
    g2.lineWidth = w * 0.62; g2.beginPath(); g2.moveTo(Xf, Yhip); g2.lineTo(Xh, Yh + w * 0.5); g2.stroke();
    // an arm out toward what they are touching
    const tgt = p.carry ? stones().find(o => o.i === p.carry.i) : (p.state === 'pause' && p.reach && now < p.reach + 1.2 && p.act && p.act.stone != null) ? stones().find(o => o.i === p.act.stone) : null;
    if (tgt) { const [Xs, Ys] = P(tgt.x, tgt.r * 0.5, tgt.z), Ys0 = Yh + (Yf - Yh) * 0.25; g2.lineWidth = w * 0.2;
      const k = Math.min(1, 0.55 * s / Math.max(1, Math.hypot(Xs - Xh, Ys - Ys0)) * 2);
      g2.beginPath(); g2.moveTo(Xh, Ys0); g2.lineTo(Xh + (Xs - Xh) * k, Ys0 + (Ys - Ys0) * k); g2.stroke(); }
    g2.beginPath(); g2.arc(Xh, Yh - w * 0.15, w * 0.36, 0, 7); g2.fillStyle = p.col; g2.fill();
  }

  // ---------------------------------------------------------------- the frame
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    phone = W < 700;
    s0 = phone ? Math.min(W / 13, H / 15) : Math.min(W / 24, H / 18); cx = W / 2; cy0 = H * (phone ? 0.42 : 0.46);
  }
  function frame(nowMs) {
    if (!on) return;
    requestAnimationFrame(frame);
    let real = null; try { real = window.__garden(); } catch (e) {}
    const full = real && ['size', 'move', 'hold', 'letGo', 'rain', 'ocean'].every(k => typeof real[k] === 'function') && real.stones && real.chain && real.oceanState && real.size()[0] > 0;
    G = full ? real : (now0() - t0 > 2.5 ? standIn() : null);   // a garden from an old cache, or none at all: the model plays silent
    const now = nowMs / 1000, dt = Math.min(0.05, now - (last || now)); last = now;
    const V = VIEWS[mode], k = Math.min(1, Math.min(0.5, now - (frame.lastCam || now)) * 1.6); frame.lastCam = now;
    cam.tilt += (V.tilt - cam.tilt) * k; cam.zoom += (V.zoom - cam.zoom) * k; cam.spin += V.spin * dt;
    const dtw = Math.min(0.5, now - (frame.lastFade || now)); frame.lastFade = now;   // wall time, so a slow machine fades as fast
    for (const m in fade) fade[m] += ((m === mode ? 1 : 0) - fade[m]) * Math.min(1, dtw * 2.2);
    tilt = cam.tilt; s = s0 * cam.zoom; cy = cy0 + H * (0.04 * fade.structure - 0.02 * fade.sound);
    yaw = 0.62 + 0.2 * Math.sin((now - t0) * 0.035) + cam.spin;   // the model turns a little, slowly, as if walked round; seen from outside it goes all the way round
    if (G) try {
      stepPeople(now, dt);
      for (const o of stones()) if (o.held && !(now < ringClock[o.i])) { rings.push({ x: o.x, z: o.z, r0: o.r * 0.9, grow: rnd(1.6, 2.6), t: now, life: rnd(3.5, 5) }); ringClock[o.i] = now + rnd(1.4, 2.4); }
    } catch (e) { if (!frame.warned) { frame.warned = true; console.error(e); } }
    g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, W, H);
    try { const c0 = drawGarden(now); drawRings(now, c0.y0); drawSpeakers(now, c0.y0, false); drawThings(now, c0); drawFrame(now, c0.y0); drawLabels(now, c0.y0); }
    catch (e) { if (!frame.warned) { frame.warned = true; console.error(e); } }   // one bad frame must not stop the model
  }

  // ---------------------------------------------------------------- the structure: a light frame above, cameras, and words on the parts
  const FRAME_Y = 3.75;
  function drawFrame(now, y0) {
    const a = fade.structure * 0.9 + fade.sound * 0.35;
    if (a < 0.02) return;
    const c = SPK.filter(sp => sp.kind === 'high');
    g2.globalAlpha = a; g2.strokeStyle = C.ink; g2.lineWidth = 1;
    g2.beginPath(); c.forEach((sp, k) => { const [X, Y] = P(sp.x, FRAME_Y, sp.z); k ? g2.lineTo(X, Y) : g2.moveTo(X, Y); }); g2.closePath(); g2.stroke();
    c.forEach(sp => { const [X0, Y0] = P(sp.x, sp.y + 0.12, sp.z), [X1, Y1] = P(sp.x, FRAME_Y, sp.z); g2.beginPath(); g2.moveTo(X0, Y0); g2.lineTo(X1, Y1); g2.stroke(); });
    // two cameras on the frame, looking down at the sand
    CAMS.forEach(([x, z]) => {
      box(x, FRAME_Y - 0.22, z, 0.13, 0.2, C.ink);
      g2.globalAlpha = a * 0.5 * fade.structure; g2.setLineDash([2, 5]); g2.strokeStyle = C.ink;
      const h = SIDE / 2;
      [[-h, -h], [h, -h], [h, h], [-h, h]].forEach(([u, v]) => { const [X0, Y0] = P(x, FRAME_Y - 0.25, z), [X1, Y1] = P((x + u) / 2 + u * 0.5, y0, (z + v) / 2 + v * 0.5);
        g2.beginPath(); g2.moveTo(X0, Y0); g2.lineTo(X1, Y1); g2.stroke(); });
      g2.setLineDash([]); g2.globalAlpha = a;
    });
    g2.globalAlpha = 1;
  }
  const CAMS = [[-2.2, 0], [2.2, 0]];
  function label(x, y, z, text, dx, dy, a) {
    if (a < 0.03) return;
    const [X, Y] = P(x, y, z), fs = phone ? 10.5 : 12.5;
    g2.globalAlpha = a; g2.strokeStyle = C.haze; g2.lineWidth = 0.8; g2.fillStyle = C.ink;
    g2.beginPath(); g2.arc(X, Y, 2, 0, 7); g2.fill();
    const tx = X + dx * (phone ? 0.7 : 1), ty = Y + dy * (phone ? 0.7 : 1);
    g2.beginPath(); g2.moveTo(X, Y); g2.lineTo(tx, ty); g2.lineTo(tx + (dx >= 0 ? 8 : -8), ty); g2.stroke();
    g2.font = `400 ${fs}px H, system-ui, sans-serif`; g2.textAlign = dx >= 0 ? 'left' : 'right'; g2.textBaseline = 'middle';
    // the words stay on the screen: on a narrow one they slide back inside the edge
    const tw = g2.measureText(text).width; let x0 = tx + (dx >= 0 ? 12 : -12);
    if (dx >= 0 && x0 + tw > W - 8) x0 = W - 8 - tw; else if (dx < 0 && x0 - tw < 8) x0 = 8 + tw;
    g2.fillText(text, x0, ty);
    g2.globalAlpha = 1;
  }
  function drawLabels(now, y0) {
    const a = fade.structure, b = fade.sound, h = SIDE / 2, E = h + 0.35;
    if (a > 0.03 && G) {
      const c = chainAt(), pd = pondAt(), hi = SPK.find(sp => sp.kind === 'high' && P(sp.x, 0, sp.z)[0] < cx) || SPK[16];
      const sub = SPK.filter(sp => sp.kind === 'sub').sort((p, q) => P(q.x, 0, q.z)[1] - P(p.x, 0, p.z)[1])[0];
      const edge = SPK.filter(sp => sp.kind === 'edge').sort((p, q) => P(q.x, 0, q.z)[1] - P(p.x, 0, p.z)[1])[1];
      label(-1.5, y0, 1.8, 'raked sand, about 12 x 12 m', -70, 60, a);
      label(edge.x, 0.3, edge.z, 'low wooden edge, 16 speakers inside', 60, 46, a);
      label(hi.x, hi.y, hi.z, '4 height speakers on light poles', -60, -30, a);
      label(CAMS[1][0], FRAME_Y - 0.2, CAMS[1][1], 'cameras: where each stone is', 60, -40, a);
      label(sub.x, 0.3, sub.z, '4 subwoofers', 50, 30, a);
      label(c.x, y0 + 2.2, c.z, 'rain chain: tuning forks', -60, -36, a);
      label(pd.x, y0, pd.z, 'pond: ocean drum', 50, -50, a);
    }
    if (b > 0.03) {                                    // every speaker has its channel number
      g2.globalAlpha = b * 0.9; g2.fillStyle = C.haze; g2.font = `400 ${phone ? 9 : 11}px H, system-ui, sans-serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle';
      let e = 0, hh = 0;
      SPK.forEach(sp => {
        const out = 1 + 0.9 / Math.max(0.1, Math.hypot(sp.x, sp.z) / h);
        const t = sp.kind === 'edge' ? String(++e) : sp.kind === 'high' ? 'h' + (++hh) : 'sub';
        const [X, Y] = P(sp.x * (sp.kind === 'edge' ? 1.07 : 1), sp.kind === 'high' ? sp.y + 0.55 : 0.1, sp.z * (sp.kind === 'edge' ? 1.07 : 1));
        g2.fillText(t, X, Y + (sp.kind === 'sub' ? s * 0.75 : sp.kind === 'edge' ? 0 : -2));
      });
      g2.globalAlpha = 1;
      const st = stones().filter(o => o.held)[0];
      if (st) label(st.x, y0 + st.r * 0.6, st.z, 'one stone = one channel, to its 3 nearest speakers', -40, -64, b);
    }
  }

  // the stand-in: the same shape as window.askaGarden, with no sound (only if the real garden cannot be reached)
  let SI = null;
  const now0 = () => performance.now() / 1000;
  function standIn() {
    if (SI) return SI;
    const Wv = 1400, Hv = 900, u = Hv / 2;
    const at = [[.30, .30, .16], [.47, .22, .09], [.62, .42, .13], [.40, .55, .2], [.23, .70, .1], [.56, .70, .14], [.76, .78, .08], [.42, .82, .075]];
    const st = at.map(([x, y, r]) => ({ px: x * Wv, py: y * Hv, rock: r * u, held: 0, off: false }));
    SI = { stones: st, size: () => [Wv, Hv], chain: { px: .19 * Wv, py: .29 * Hv, R: 30, on: false }, oceanState: { px: Wv, py: .5 * Hv, R: .46 * u, on: false },
      hold: i => { st[i].held = 1; }, letGo: i => { st[i].held = 0; }, move: (i, fx, fy) => { st[i].px = fx * Wv; st[i].py = fy * Hv; },
      rain: () => { SI.chain.on = !SI.chain.on; }, ocean: on => { SI.oceanState.on = !!on; }, silent: true };
    return SI;
  }

  // ---------------------------------------------------------------- touching the model
  let drag = null;
  function stoneUnder(X, Y) {
    const [x, z] = ground(X, Y);
    let best = null, bd = 1e9;
    for (const o of stones()) { const d = Math.hypot(x - o.x, z - o.z) - o.r; if (d < 0.5 && d < bd) { bd = d; best = o; } }
    return best;
  }
  function down(e) {
    if (!G) return;
    const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
    const [x, z] = ground(X, Y), c = chainAt(), pd = pondAt();
    if (Math.hypot(x - c.x, z - c.z) < 0.8) { G.rain(); return; }
    if (Math.hypot(x - pd.x, z - pd.z) < pd.R) { G.ocean(!G.oceanState.on); return; }
    const o = stoneUnder(X, Y); if (!o) return;
    drag = { i: o.i, dx: o.x - x, dz: o.z - z, x0: X, y0: Y, moved: false, was: o.held };
    if (!o.held) G.hold(o.i);
    cv.setPointerCapture(e.pointerId);
  }
  function move(e) {
    const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top;
    if (!drag) { cv.style.cursor = G && stoneUnder(X, Y) ? 'grab' : 'default'; return; }
    if (!drag.moved && Math.hypot(X - drag.x0, Y - drag.y0) < 6) return;
    drag.moved = true; cv.style.cursor = 'grabbing';
    const [x, z] = ground(X, Y), h = SIDE / 2 - 0.6;
    const [fx, fy] = toF(Math.max(-h, Math.min(h, x + drag.dx)), Math.max(-h, Math.min(h, z + drag.dz)));
    G.move(drag.i, fx, fy);
  }
  function up() { if (drag && drag.was && !drag.moved) G.letGo(drag.i); drag = null; cv.style.cursor = 'default'; }

  window.askaWorld = {
    mount(canvas, getGarden) {
      cv = canvas; g2 = cv.getContext('2d'); window.__garden = getGarden;
      addEventListener('resize', () => on && size());
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      // a few people who only watch from outside the edge
      for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + 0.4, R = SIDE / 2 + rnd(1.4, 2.6);
        watchers.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, h: rnd(1.5, 1.85), col: CLOTHES[k % CLOTHES.length], state: 'stand', phase: 0 }); }
    },
    set mode(m) { if (VIEWS[m]) mode = m; },
    get mode() { return mode; },
    start() { if (on) return; on = true; t0 = performance.now() / 1000; size(); nextIn = 0; requestAnimationFrame(frame); },
    // leaving the model: the people go, and everything they set playing falls silent, so the garden is yours
    stop() {
      on = false; people.length = 0; rings.length = 0;
      if (G) { G.stones.forEach((b, i) => { if (b.held) G.letGo(i); }); if (G.chain.on) G.rain(); if (G.oceanState.on) G.ocean(false); }
    },
  };
})();
