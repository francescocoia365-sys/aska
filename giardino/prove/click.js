// Prova dei click: registra l'uscita del giardino (dopo il limiter) con un worklet e cerca i salti nel suono.
// Uso: python3 -m http.server 8765 dalla radice del repo, poi: node giardino/prove/click.js <stop|drag|steady|low|rain|mouse|all> [porta] [secondi] [etichetta]
// Scrive /tmp/aska-cap-<caso>-<etichetta>.wav e l'elenco dei click (ALONE = salto isolato, attack = attacco naturale).
const { chromium } = require('playwright'); const fs = require('fs');
const which = process.argv[2] || 'stop', port = process.argv[3] || '8765';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'] });
  const c = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/?seed=7&noguide`); await p.waitForTimeout(2500);
  await p.mouse.click(30, 400);                               // empty sand: wakes the audio
  await p.waitForTimeout(3500);                               // samples load
  await p.evaluate(async () => {
    const g = askaGarden, ctx = g.ctx;
    const code = `class R extends AudioWorkletProcessor { constructor () { super(); this.b = new Float32Array(8192); this.n = 0; }
      process (i) { const a = i[0]; if (a && a[0]) { const l = a[0], r = a[1] || a[0]; for (let k = 0; k < l.length; k++) { this.b[this.n++] = l[k]; this.b[this.n++] = r[k]; } if (this.n >= 8192) { this.port.postMessage(this.b.slice(0, this.n)); this.n = 0; } } return true; } }
      registerProcessor('rec', R);`;
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    const n = new AudioWorkletNode(ctx, 'rec', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' });
    window.__cap = []; window.__t0 = ctx.currentTime; window.__marks = [];
    n.port.onmessage = e => window.__cap.push(e.data);
    g.out.connect(n); window.__rec = n;
    window.mark = s => window.__marks.push([+(ctx.currentTime - window.__t0).toFixed(3), s]);
  });
  const pos = i => p.evaluate(i => askaGarden.pos(i), i);
  const mark = s => p.evaluate(s => mark(s), s);
  const tap = async (i, s) => { const [x, y] = await pos(i); await mark(s || 'tap ' + i); await p.mouse.click(x, y); };
  if (which === 'stop') {                                     // stop a stone while its note is still coming in
    for (const [i, ms] of [[3, 150], [0, 200], [1, 250], [5, 120]]) { await tap(i, 'on ' + i); await p.waitForTimeout(ms); await tap(i, 'off ' + i); await p.waitForTimeout(3000); }
  } else if (which === 'drag') {                              // carry a sounding stone up through the notes, then sideways
    for (const i of [2, 0]) {
      await tap(i, 'on ' + i); await p.waitForTimeout(2500);
      const [x, y] = await pos(i); await p.mouse.move(x, y); await p.mouse.down(); await mark('drag up ' + i);
      for (let k = 1; k <= 20; k++) { await p.mouse.move(x, y - k * 10); await p.waitForTimeout(30); }
      await mark('drag side ' + i);
      for (let k = 1; k <= 20; k++) { await p.mouse.move(x + k * 12, y - 200); await p.waitForTimeout(25); }
      await p.mouse.up(); await mark('drop ' + i); await p.waitForTimeout(5000);
      await tap(i, 'off ' + i); await p.waitForTimeout(1500);
    }
  } else if (which === 'steady') {                            // several stones left alone
    for (const i of [0, 1, 3, 5, 7]) { await tap(i, 'on ' + i); await p.waitForTimeout(400); }
    await p.mouse.move(640, 400); await p.waitForTimeout(+(process.argv[4] || 70) * 1000);
  } else if (which === 'low') {                               // the low stone alone
    await tap(0, 'on 0'); await p.mouse.move(640, 400); await p.waitForTimeout(40000);
  } else if (which === 'rain') {
    const [x, y] = await p.evaluate(() => [askaGarden.chain.px, askaGarden.chain.py]); await mark('rain'); await p.mouse.click(x, y); await p.mouse.move(640, 400); await p.waitForTimeout(40000);
  } else if (which === 'all') {                               // everything on, a pointer wandering, a stone carried now and then
    for (const i of [0, 1, 2, 4, 6]) { await tap(i, 'on ' + i); await p.waitForTimeout(300); }
    await p.evaluate(() => { askaGarden.rain(); askaGarden.ocean(true); }); await mark('rain+sea');
    const T = Date.now() + (+(process.argv[4] || 80)) * 1000; let k = 0;
    while (Date.now() < T) {
      k++; await p.mouse.move(640 + 500 * Math.sin(k / 3), 400 + 250 * Math.cos(k / 2)); await p.waitForTimeout(700);
      if (k % 9 === 0) { const i = [2, 4, 6][(k / 9) % 3 | 0], [x, y] = await pos(i); await mark('carry ' + i); await p.mouse.move(x, y); await p.mouse.down(); for (let j = 1; j <= 6; j++) await p.mouse.move(x + j * 4, y + (k % 2 ? -1 : 1) * j * 14); await p.mouse.up(); }
      if (k % 14 === 0) { await tap(1, 'off 1'); await p.waitForTimeout(900); await tap(1, 'on 1'); }
    }
  } else if (which === 'mouse') {                             // the listener follows the pointer
    for (const i of [1, 3]) { await tap(i, 'on ' + i); await p.waitForTimeout(400); }
    await p.waitForTimeout(3000); await mark('mouse');
    for (let k = 0; k < 120; k++) { await p.mouse.move(640 + 500 * Math.sin(k / 6), 400 + 250 * Math.cos(k / 4)); await p.waitForTimeout(40); }
    await p.waitForTimeout(2000);
  }
  await p.waitForTimeout(600);
  const res = await p.evaluate(() => {
    const sr = askaGarden.ctx.sampleRate; let n = 0; for (const a of __cap) n += a.length; n >>= 1;
    const L = new Float32Array(n), R = new Float32Array(n); let k = 0; for (const a of __cap) for (let i = 0; i < a.length; i += 2) { L[k] = a[i]; R[k] = a[i + 1]; k++; }
    const events = [];
    for (const [name, x] of [['L', L], ['R', R]]) {
      const W = 32, m = Math.floor((n - 2) / W), e = new Float32Array(m);
      for (let w = 0; w < m; w++) { let s = 0; for (let i = w * W + 2; i < w * W + W + 2; i++) { const d = x[i] - 2 * x[i - 1] + x[i - 2]; s += d * d; } e[w] = Math.sqrt(s / W); }
      for (let w = 70; w < m - 70; w++) {
        const near = []; for (let j = w - 64; j <= w + 64; j++) if (Math.abs(j - w) > 3) near.push(e[j]); near.sort((a, b) => a - b);
        const base = near[near.length >> 1] + 1e-9, ratio = e[w] / base;
        if (ratio > 8 && e[w] > 3e-6) {
          let pk = 0; for (let i = w * W - 400; i < w * W + 400; i++) pk = Math.max(pk, Math.abs(x[i] || 0));
          const t = +(w * W / sr).toFixed(3), last = events[events.length - 1];
          if (last && last[0] === name && t - last[1] < 0.03) { if (ratio > last[2]) { last[2] = ratio; last[3] = e[w]; } }
          else { let after = 0; for (let j = w + 3; j <= w + 8; j++) after = Math.max(after, e[j]); events.push([name, t, ratio, e[w], pk, e[w] / (after + 1e-12)]); }
        }
      }
    }
    let pk = 0, sq = 0; for (let i = 0; i < n; i++) { pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); sq += L[i] * L[i]; }
    const pcm = new Int16Array(n * 2); for (let i = 0; i < n; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    let bin = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
    return { sr, seconds: n / sr, peakDb: 20 * Math.log10(pk + 1e-12), rmsDb: 10 * Math.log10(sq / n + 1e-12), marks: __marks, events: events.map(v => [v[0], v[1], +(20 * Math.log10(v[2])).toFixed(1), +(20 * Math.log10(v[3])).toFixed(1), +(20 * Math.log10(v[4] + 1e-9)).toFixed(1), v[5] > 5 ? 'ALONE x' + v[5].toFixed(0) : 'attack']), pcm: btoa(bin) };
  });
  const pcm = Buffer.from(res.pcm, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(res.sr, 24); h.writeUInt32LE(res.sr * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  const tag = process.argv[5] || 'a';
  fs.writeFileSync(`/tmp/aska-cap-${which}-${tag}.wav`, Buffer.concat([h, pcm]));
  console.log(which, tag, `${res.seconds.toFixed(1)} s, peak ${res.peakDb.toFixed(1)} dB, rms ${res.rmsDb.toFixed(1)} dB, clicks ${res.events.length}`);
  console.log('marks', res.marks.map(m => m.join(' ')).join(' | '));
  console.log('events [ch, t, dB over its surroundings, level of the edge, peak near]'); for (const e of res.events.slice(0, 60)) console.log(' ', e.join('  '));
  console.log(errs.join('|') || 'no errors');
  await b.close();
})();
