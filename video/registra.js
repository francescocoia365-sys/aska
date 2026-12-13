/* registra.js: il giardino si registra da solo dal primo suono; "share" apre un pannello con le anteprime vive
   di story (9:16), post (4:5) e square (1:1): inquadratura da trascinare, inizio e fine, scritta si' / no;
   poi condivide (telefono: foglio di sistema con Instagram) o salva (computer)
   l'ultimo pezzo suonato come video verticale 9:16 con audio (storie e reel di Instagram).
   Uso: AskaRec.attach(window.askaGarden)  (askaGarden = { canvas, ctx, out, onAudio(cb), alwaysDraw })
   Non tocca il giardino: copia il suo canvas su una tela 1080x1920 e ascolta il nodo `out`.

   Come tiene "gli ultimi secondi": un file compresso non si taglia, quindi girano due registrazioni
   sfalsate di mezzo giro (giro = SEG secondi). Ognuna ricomincia da capo quando arriva a SEG; all'export
   si tiene la piu' lunga, che ha sempre fra SEG/2 e SEG secondi (o tutto, se si e' suonato meno).
   Nei silenzi lunghi le registrazioni si mettono in pausa: nel video resta solo quando si suona. */
(function () {
  const LIB = new URL('lib/mediabunny.min.mjs', (document.currentScript && document.currentScript.src) || location.href).href;
  const W = 1080, H = 1920, PIC = 1350, FPS = 30, SEG = 60;
  const FADE_OUT = 2.4, FADE_IN = 1.0, NAME_IN = 1.4, SND_IN = 1.0;   // la fine sfuma; l'inizio entra dolce in un secondo (Francesco, 13.12.2026), immagine e suono
  const QUIET_DB = -62, QUIET_S = 2.5;            // sotto questo livello per tanto tempo = pausa
  const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2',
                 'video/mp4;codecs=avc1', ...(window.chrome ? [] : ['video/mp4']),   // 'video/mp4' nudo solo fuori da Chrome (Safari = H.264)
                 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const pickType = () => (window.MediaRecorder && TYPES.find(t => MediaRecorder.isTypeSupported(t))) || '';

  const css = `
  .arec{position:fixed;right:48px;bottom:34px;z-index:20;font:300 13px/1 H,'Hanken Grotesk',system-ui,sans-serif;letter-spacing:.03em;color:var(--mute,#87837c);display:flex;align-items:center;gap:9px;user-select:none;transition:opacity .6s}
  .arec button{all:unset;cursor:pointer;color:inherit}
  .arec button:hover{color:var(--ink,#2a2826)}
  .arec .dot{width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.25;transition:opacity .6s}
  .arec.live .dot{opacity:.8;animation:arecp 2.4s ease-in-out infinite}
  .arec.off{opacity:0;pointer-events:none}
  @keyframes arecp{50%{opacity:.25}}
  .arec-sheet{position:fixed;inset:0;z-index:30;background:color-mix(in srgb,var(--bg,#ecebe6) 94%,transparent);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;opacity:0;pointer-events:none;transition:opacity .5s;font:300 13px/1.4 H,'Hanken Grotesk',system-ui,sans-serif;color:var(--ink,#2a2826);letter-spacing:.03em;user-select:none}
  .arec-sheet.open{opacity:1;pointer-events:auto}
  .arec-sheet button{all:unset;cursor:pointer;color:var(--mute,#87837c)} .arec-sheet button:hover,.arec-sheet button.on{color:var(--ink,#2a2826)}
  .arec-sheet [hidden]{display:none!important}
  .arec-sheet>*{transition:opacity .5s} .arec-sheet.wait>:not(.hint){opacity:.18;pointer-events:none}
  .arec-sheet .fm{display:flex;align-items:flex-end;gap:28px}
  .arec-sheet .fm figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:12px;cursor:pointer;opacity:.42;transition:opacity .3s}
  .arec-sheet .fm figure.on{opacity:1}
  .arec-sheet .fm canvas{position:static;inset:auto;display:block;box-shadow:0 18px 50px rgba(42,40,38,.16);touch-action:none}
  .arec-sheet .fm figure.on canvas.drag{cursor:ns-resize}
  .arec-sheet .fm figcaption{color:var(--mute,#87837c)} .arec-sheet .fm figure.on figcaption{color:var(--ink,#2a2826)}
  .arec-sheet .tl{position:relative;width:min(560px,84vw);height:26px;touch-action:none;cursor:pointer}
  .arec-sheet .tl i{position:absolute;top:12px;height:1px;left:0;right:0;background:var(--mute,#87837c);opacity:.35}
  .arec-sheet .tl b{position:absolute;top:11px;height:3px;background:var(--ink,#2a2826);opacity:.75}
  .arec-sheet .tl u{position:absolute;top:5px;width:1px;height:15px;background:var(--ink,#2a2826);cursor:ew-resize}
  .arec-sheet .tl u::after{content:"";position:absolute;left:-10px;right:-10px;top:-6px;bottom:-6px}
  .arec-sheet .tl s{position:absolute;top:9px;width:7px;height:7px;margin-left:-3px;border-radius:50%;background:var(--ink,#2a2826);opacity:.5;pointer-events:none}
  .arec-sheet .row{display:flex;gap:26px;flex-wrap:wrap;justify-content:center;align-items:baseline}
  .arec-sheet .row .t{color:var(--mute,#87837c);min-width:120px;text-align:center}
  .arec-sheet .go{color:var(--ink,#2a2826)!important;font-size:17px}
  .arec-sheet .hint{color:var(--mute,#87837c);font-size:12px;height:14px}
  @media (max-width:760px){.arec{right:22px}.arec-sheet{gap:22px}.arec-sheet .fm{gap:14px}.arec-sheet .row{gap:18px}}`;

  function attach(g, opt = {}) {
    const o = Object.assign({ seconds: SEG, mark: 'aska matsumiya', url: 'askamusic.com', bg: null }, opt);
    const type = pickType();
    if (/[?&]norec\b/.test(location.search)) return null;          // ?norec = sito senza video, per capire se un problema dipende da qui
    if (!type || !HTMLCanvasElement.prototype.captureStream) return null;  // browser senza registrazione: niente tasto
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const ui = document.createElement('div'); ui.className = 'arec off';
    ui.innerHTML = `<span class="dot"></span><button class="main" aria-label="share a video of what you played">share</button>`;
    document.body.appendChild(ui);
    const btn = ui.querySelector('button.main');

    const sheet = document.createElement('div'); sheet.className = 'arec-sheet';
    sheet.innerHTML = `<div class="fm">${['story', 'post', 'square', 'audio'].map(f => `<figure data-f="${f}"><canvas></canvas><figcaption>${f}</figcaption></figure>`).join('')}</div>
      <div class="tl"><i></i><b></b><u data-h="0"></u><u data-h="1"></u><s></s></div>
      <div class="row"><span class="t"></span><button data-a="name" title="name and site on the video">name</button><button data-a="sound" title="listen while you choose">sound</button></div>
      <div class="row"><button class="go" data-a="go">share</button><button data-a="close">close</button></div>
      <div class="hint"></div>`;
    document.body.appendChild(sheet);
    const vid = document.createElement('video'); vid.playsInline = true; vid.muted = true; vid.preload = 'auto';

    // tela verticale
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const outc = tela.getContext('2d');
    // Movimento morbido (Francesco, 13.12: "movimenti troppo rapidi, non mi rilassa"): il video e' la media degli ultimi
    // SOFT fotogrammi (circa 200 ms di posa), come un otturatore lento: le onde scorrono invece di scattare.
    const SOFT = 6, ring = Array.from({ length: SOFT }, () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; });
    const rctx = ring.map(c => c.getContext('2d'));
    let c2 = rctx[0], ri = 0, rn = 0, lastShot = 0;
    const bg = o.bg || getComputedStyle(document.body).backgroundColor || '#ecebe6';
    const ink = getComputedStyle(document.body).color || '#2a2826';
    const fam = getComputedStyle(document.body).fontFamily || 'sans-serif';   // la scritta nel video usa il carattere della pagina
    let raf = 0, prevAlways = false;
    let ms = null, dest = null, an = null, abuf = null;
    let slots = [], live = false, quietFor = 0, exporting = false;

    // Inquadratura ferma (chiesto da Francesco: niente movimento, deve rilassare). Il riquadro non segue piu' la mano.
    // Schermo verticale (telefono): il giardino riempie la storia. Schermo largo: il centro del giardino fa da quadro 4:5
    // in mezzo alla storia, col colore del giardino sopra e sotto (letto dal canvas, cosi' segue i cambi di colore).
    const px = document.createElement('canvas'); px.width = px.height = 1; const pxc = px.getContext('2d', { willReadFrequently: true });
    let paperT = bg, paperB = bg, paperN = 0;
    const rgba = (c, al) => c.replace('rgb(', 'rgba(').replace(')', `,${al})`);
    function readPaper(src) {                        // colore del giardino in alto e in basso (puo' sfumare), una volta ogni tanto
      const at = y => { pxc.drawImage(src, Math.floor(src.width / 2), y, 1, 1, 0, 0, 1, 1); const d = pxc.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; };
      try { paperT = at(3); paperB = at(src.height - 4); } catch (_) {}
    }
    function cover(src, dx, dy, dw, dh) {            // riempie il rettangolo tagliando il meno possibile, dal centro
      const sw = src.width, sh = src.height, s = Math.max(dw / sw, dh / sh), cw = dw / s, ch = dh / s;
      c2.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, dx, dy, dw, dh);
    }
    function draw(force) {
      const now = performance.now();
      if (!force && now - lastShot < 1000 / FPS - 3) return;     // una posa ogni trentesimo di secondo
      if (force) rn = 0;                                         // registrazione nuova: niente resti di quella prima
      lastShot = now; c2 = rctx[ri]; ri = (ri + 1) % SOFT; rn = Math.min(SOFT, rn + 1);
      compose();
      for (let k = 0; k < rn; k++) { outc.globalAlpha = 1 / (k + 1); outc.drawImage(ring[(ri - 1 - k + 2 * SOFT) % SOFT], 0, 0); }
      outc.globalAlpha = 1;
    }
    function compose() {
      // se il giardino offre la sua veduta verticale (askaGarden.portrait: un canvas 9:16 con tutti gli elementi
      // ricomposti, disegnato mentre alwaysDraw e' vero) si registra quella; altrimenti lo schermo com'e'
      const pv = g.portrait, src = pv && pv.width > 0 && pv.height > pv.width ? pv : g.canvas;
      if (src.width / src.height < 0.66) cover(src, 0, 0, W, H);
      else {
        if (paperN++ % 20 === 0) readPaper(src);
        const y0 = (H - PIC) / 2, y1 = y0 + PIC, F = 110;
        cover(src, 0, y0, W, PIC);
        c2.fillStyle = paperT; c2.fillRect(0, 0, W, y0);
        c2.fillStyle = paperB; c2.fillRect(0, y1, W, H - y1);
        let gr = c2.createLinearGradient(0, y0, 0, y0 + F); gr.addColorStop(0, paperT); gr.addColorStop(1, rgba(paperT, 0));   // il quadro si scioglie nel fondo
        c2.fillStyle = gr; c2.fillRect(0, y0, W, F);
        gr = c2.createLinearGradient(0, y1 - F, 0, y1); gr.addColorStop(0, rgba(paperB, 0)); gr.addColorStop(1, paperB);
        c2.fillStyle = gr; c2.fillRect(0, y1 - F, W, F);
      }
    }
    function loop() { draw(); raf = requestAnimationFrame(loop); }
    // eta' di una registrazione = tempo vero registrato (orologio, non i fotogrammi: in una scheda nascosta rallentano)
    const age = sl => (sl.pausedAt || performance.now()) - sl.t0 - sl.paused;
    function rotate() {                              // il primo giro e' a meta': parte il secondo; chi arriva a SEG ricomincia
      if (!live || exporting) return;
      if (slots.length === 1 && age(slots[0]) >= o.seconds * 500) slots.push(newSlot());
      slots.forEach((sl, i) => { if (age(sl) >= o.seconds * 1000) { drop(sl); slots[i] = newSlot(); } });
    }
    function setup() {                               // una volta sola, dopo il primo suono
      if (ms || !g.ctx || !g.out) return false;
      dest = g.ctx.createMediaStreamDestination(); g.out.connect(dest);
      an = g.ctx.createAnalyser(); an.fftSize = 1024; g.out.connect(an); abuf = new Float32Array(an.fftSize);
      ms = new MediaStream([...tela.captureStream(FPS).getVideoTracks(), ...dest.stream.getAudioTracks()]);
      setInterval(listen, 150);
      return true;
    }
    function newSlot() {
      const sl = { rec: new MediaRecorder(ms, { mimeType: type, videoBitsPerSecond: 8e6, audioBitsPerSecond: 192e3 }), chunks: [], t0: performance.now(), paused: 0, pausedAt: 0 };
      sl.rec.ondataavailable = e => e.data.size && sl.chunks.push(e.data);
      sl.rec.start(1000);
      return sl;
    }
    function drop(sl) { sl.rec.ondataavailable = null; if (sl.rec.state !== 'inactive') sl.rec.stop(); sl.chunks = []; }

    function level() {
      an.getFloatTimeDomainData(abuf); let s = 0;
      for (let i = 0; i < abuf.length; i++) s += abuf[i] * abuf[i];
      return 10 * Math.log10(s / abuf.length + 1e-12);
    }
    function listen() {                              // suona -> registra; silenzio lungo -> pausa
      if (exporting || sheet.classList.contains('open')) return;
      rotate();
      const loud = level() > QUIET_DB;
      quietFor = loud ? 0 : quietFor + 0.15;
      if (loud && !live) wake();
      else if (live && quietFor > QUIET_S) sleep();
    }
    function wake() {
      live = true; ui.classList.remove('off'); ui.classList.add('live');
      prevAlways = !!g.alwaysDraw; g.alwaysDraw = true;
      if (!slots.length) { draw(true); slots.push(newSlot()); }
      else slots.forEach(sl => { if (sl.rec.state === 'paused') sl.rec.resume(); if (sl.pausedAt) { sl.paused += performance.now() - sl.pausedAt; sl.pausedAt = 0; } });
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function sleep() {
      live = false; ui.classList.remove('live');
      slots.forEach(sl => { if (sl.rec.state === 'recording') { sl.rec.pause(); sl.pausedAt = performance.now(); } });
      cancelAnimationFrame(raf); g.alwaysDraw = prevAlways;
    }

    // --- share: un tocco chiude il pezzo e apre il pannello; li' si sceglie il formato e lo si regola
    const FMT = { story: [1080, 1920], post: [1080, 1350], square: [1080, 1080], audio: [1080, 1080] };   // audio: solo il suono (il riquadro serve all'anteprima)
    const st8 = { f: 'story', y: { story: 0.5, post: 0.5, square: 0.5 }, a: 0, b: 0, name: true, get audio() { return this.f === 'audio'; } };  // y = dove sta il ritaglio (0 su, 1 giu')
    let master = null, ready = null, dur = 0, made = null, madeKey = '', busy = false, praf = 0;
    const figs = [...sheet.querySelectorAll('figure')], tl = sheet.querySelector('.tl');
    const hint = sheet.querySelector('.hint'), go = sheet.querySelector('[data-a=go]');
    const canFiles = () => !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'video/mp4' })], 'x.mp4', { type: 'video/mp4' })] }));

    function finalize() {                            // chiude la registrazione piu' lunga e da' il file 9:16
      if (exporting) return ready;
      if (!slots.length) return ready || Promise.resolve(null);
      exporting = true;
      const keep = slots.reduce((a, b) => (age(b) > age(a) ? b : a)), keepS = age(keep) / 1000;
      slots.forEach(sl => { if (sl !== keep) drop(sl); });
      slots = [];
      if (keep.rec.state === 'paused') keep.rec.resume();
      keep.pausedAt = 0;
      ready = new Promise(ok => {
        keep.rec.onstop = () => {
          master = new Blob(keep.chunks, { type: type.split(';')[0] });
          exporting = false; live = false; quietFor = 0;
          cancelAnimationFrame(raf); raf = 0; g.alwaysDraw = prevAlways;
          ui.classList.remove('live');
          window.dispatchEvent(new CustomEvent('askarec', { detail: { blob: master, type, seconds: keepS } }));
          ok(master);
        };
        keep.rec.stop();
      });
      return ready;
    }

    // la scritta: piccola, in basso, dentro il formato scelto
    // in basso a sinistra: nella veduta verticale il lago entra da destra e il centro e' delle pietre;
    // nella storia resta sopra la fascia che Instagram copre in fondo
    function mark(ctx, w, h, k, al = 1) {
      const x = 84 * k, y = h - (h > w * 1.5 ? 268 : 96) * k;
      ctx.save(); ctx.fillStyle = ink; ctx.textAlign = 'left';
      ctx.globalAlpha = .8 * al; ctx.font = `300 ${34 * k}px ${fam}`; ctx.fillText(o.mark, x, y);
      ctx.globalAlpha = .5 * al; ctx.font = `300 ${26 * k}px ${fam}`; ctx.fillText(o.url, x, y + 40 * k);
      ctx.restore();
    }
    const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    const fadeOut = (t, d) => ease(1 - (d - t) / Math.min(FADE_OUT, d / 3));       // 0 = niente, 1 = tutto sfumato
    function veil(ctx, w, h, a) {                    // sfuma nel colore che il video ha in alto in quel momento
      const d = ctx.getImageData(Math.floor(w / 2), 1, 1, 1).data;
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = `rgb(${d[0]},${d[1]},${d[2]})`; ctx.fillRect(0, 0, w, h); ctx.restore();
    }
    const topOf = f => Math.round((H - FMT[f][1]) * st8.y[f]);

    // anteprime vive: un solo video, disegnato nei tre riquadri
    function sizePreviews() {
      const vw = Math.min(innerWidth * 0.86, 760), vh = innerHeight * (innerWidth < 760 ? 0.34 : 0.44);
      const sum = FMT.story[0] / FMT.story[1] + FMT.post[0] / FMT.post[1] + 2;      // larghezze a parita' di altezza
      const h = Math.min(vh, (vw - 3 * 28) / sum), d = devicePixelRatio || 1;
      figs.forEach(fg => {
        const [w0, h0] = FMT[fg.dataset.f], c = fg.querySelector('canvas'), hh = h, cw = hh * w0 / h0;   // stessa altezza per tutti
        c.style.width = cw + 'px'; c.style.height = hh + 'px'; c.width = Math.round(cw * d); c.height = Math.round(hh * d);
        c.classList.toggle('drag', fg.dataset.f === 'post' || fg.dataset.f === 'square');
      });
    }
    function paintPreviews() {
      if (vid.readyState >= 2) {
        if (vid.currentTime >= st8.b - 0.05 || vid.currentTime < st8.a - 0.3) vid.currentTime = st8.a;   // gira dentro inizio / fine
        figs.forEach(fg => {
          const f = fg.dataset.f, c = fg.querySelector('canvas'), x = c.getContext('2d'), [w, h] = FMT[f], k = c.width / w;
          if (f === 'audio') { paintWave(c, x); return; }
          const t = vid.currentTime - st8.a, out = fadeOut(t, st8.b - st8.a);
          x.globalAlpha = 1; x.drawImage(vid, 0, topOf(f), w, h, 0, 0, c.width, c.height);
          if (st8.name) mark(x, c.width, c.height, k, ease(t / NAME_IN));
          if (t < FADE_IN) veil(x, c.width, c.height, 1 - ease(t / FADE_IN));
          if (out > 0) veil(x, c.width, c.height, out);
        });
      }
      const t = (vid.currentTime - 0) / (dur || 1);
      tl.querySelector('s').style.left = (t * 100) + '%';
      praf = requestAnimationFrame(paintPreviews);
    }
    // il riquadro "audio": la forma del suono a righe sottili su carta, scure dove e' gia' passato
    let peaks = null;
    function paintWave(c, x) {
      const w = c.width, h = c.height, n = 48, m = w * .14, step = (w - 2 * m) / (n - 1);
      x.globalAlpha = 1; x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#ecebe6'; x.fillRect(0, 0, w, h);
      x.fillStyle = ink;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1) * dur, inside = t >= st8.a && t <= st8.b, v = peaks ? peaks[Math.min(peaks.length - 1, Math.floor(i / n * peaks.length))] : .12;
        const bh = Math.max(2, v * h * .5);
        x.globalAlpha = !inside ? .12 : t <= vid.currentTime ? .8 : .32;
        x.fillRect(Math.round(m + i * step), Math.round((h - bh) / 2), Math.max(1, Math.round(w / 220)), Math.round(bh));
      }
      x.globalAlpha = 1;
    }
    async function readPeaks(m) {
      peaks = null;
      try {
        const buf = await g.ctx.decodeAudioData(await m.arrayBuffer()), d = buf.getChannelData(0), n = 48, len = Math.floor(d.length / n), p = [];
        for (let i = 0; i < n; i++) { let mx = 0; for (let j = i * len; j < (i + 1) * len; j += 16) mx = Math.max(mx, Math.abs(d[j])); p.push(mx); }
        const top = Math.max(...p, 1e-4); if (m === master) peaks = p.map(v => Math.sqrt(v / top));
      } catch (e) {}
    }
    function paintControls() {
      figs.forEach(fg => fg.classList.toggle('on', fg.dataset.f === st8.f));
      const A = st8.a / dur * 100, B = st8.b / dur * 100, us = tl.querySelectorAll('u');
      us[0].style.left = A + '%'; us[1].style.left = B + '%';
      Object.assign(tl.querySelector('b').style, { left: A + '%', width: (B - A) + '%' });
      const t = x => { x = Math.round(x); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
      sheet.querySelector('.t').textContent = `${t(st8.a)} – ${t(st8.b)} · ${Math.round(st8.b - st8.a)} s`;
      sheet.querySelector('[data-a=name]').classList.toggle('on', st8.name);     // acceso = inchiostro, spento = grigio
      sheet.querySelector('[data-a=sound]').classList.toggle('on', !vid.muted);
      sheet.querySelector('[data-a=name]').style.visibility = st8.audio ? 'hidden' : '';
      go.textContent = canFiles() ? 'share' : 'save';
      hint.textContent = st8.audio ? 'the sound alone, as a wav file' : st8.f === 'story' ? '' : 'drag the picture to frame it';
      if (key() !== madeKey) made = null;
      plan();
    }
    const key = () => (st8.audio ? ['audio', st8.a.toFixed(2), st8.b.toFixed(2)] : [st8.f, topOf(st8.f), st8.a.toFixed(2), st8.b.toFixed(2), st8.name]).join('|');

    async function openPanel() {
      sheet.classList.add('open', 'wait'); ui.classList.add('off'); hint.textContent = 'one moment';   // si apre subito: il tocco si vede
      const m = await ready; if (!m) { sheet.classList.remove('wait'); return closePanel(); }
      if (vid.src) URL.revokeObjectURL(vid.src);
      vid.src = URL.createObjectURL(m);
      await new Promise(r => { vid.onloadedmetadata = r; setTimeout(r, 3000); });
      dur = isFinite(vid.duration) && vid.duration > 0 ? vid.duration : await realDuration(m);
      st8.a = 0; st8.b = dur; made = null;
      sizePreviews(); paintControls(); readPeaks(m);
      sheet.classList.remove('wait'); plan();
      vid.currentTime = 0; vid.play().catch(() => {});
      cancelAnimationFrame(praf); praf = requestAnimationFrame(paintPreviews);
    }
    async function realDuration(m) {                 // i webm di MediaRecorder a volte non dicono la durata
      vid.currentTime = 1e9; await new Promise(r => { vid.ontimeupdate = r; setTimeout(r, 1500); });
      const d = vid.duration; vid.ontimeupdate = null; vid.currentTime = 0; return isFinite(d) ? d : 30;
    }
    function closePanel() {
      sheet.classList.remove('open'); vid.pause(); cancelAnimationFrame(praf); hint.textContent = '';
      clearTimeout(prepT); if (job && job.conv) { try { job.conv.cancel(); } catch (e) {} } job = null;
      ui.classList.remove('off');                    // al prossimo suono si ricomincia da capo
    }

    // esportazione: ritaglio, inizio / fine, scritta; audio copiato
    function sound(MB, D, codec) {                   // il suono entra in un soffio e sfuma alla fine
      const t0a = { v: null }, rel = ts => { if (t0a.v === null) t0a.v = ts; return ts - t0a.v; };
      return Object.assign({ forceTranscode: true,
        process: smp => {
          const t = rel(smp.timestamp), n = smp.numberOfFrames, ch = smp.numberOfChannels, sr = smp.sampleRate;
          if (t > SND_IN && t + n / sr < D - FADE_OUT) return smp;
          const data = new Float32Array(n * ch), one = new Float32Array(n);
          for (let c = 0; c < ch; c++) {
            smp.copyTo(one, { planeIndex: c, format: 'f32-planar' });
            for (let i = 0; i < n; i++) { const tt = t + i / sr; one[i] *= Math.min(ease(tt / SND_IN), 1 - fadeOut(tt, D)); }
            data.set(one, c * n);
          }
          return new MB.AudioSample({ data, format: 'f32-planar', numberOfChannels: ch, sampleRate: sr, timestamp: smp.timestamp });
        } }, codec ? { codec } : {});
    }
    async function renderAudio(j) {                  // solo il suono, wav: stesso inizio / fine, stessa sfumatura
      const A = st8.a, B = st8.b, MB = await import(LIB);
      const input = new MB.Input({ formats: MB.ALL_FORMATS, source: new MB.BlobSource(master) });
      const output = new MB.Output({ format: new MB.WavOutputFormat(), target: new MB.BufferTarget() });
      const conv = await MB.Conversion.init({ input, output, showWarnings: false, trim: { start: A, end: B },
        video: { discard: true }, audio: sound(MB, B - A, 'pcm-s16') });
      if (!conv.isValid) throw new Error('conversion not possible');
      j.conv = conv; await conv.execute();
      return new Blob([output.target.buffer], { type: 'audio/wav' });
    }
    // un lavoro alla volta: parte da solo poco dopo l'ultima regolazione, cosi' al tocco su share il file e' gia' pronto
    // (sul telefono il foglio di condivisione si apre solo subito dopo il tocco)
    let job = null, prepT = 0, waiting = false;
    function render() {
      const k = key();
      if (made && madeKey === k) return Promise.resolve(made);
      if (job && job.key === k) return job.promise;
      if (job && job.conv) { try { job.conv.cancel(); } catch (e) {} }
      const j = { key: k, conv: null }; job = j;
      j.promise = (st8.audio ? renderAudio(j) : renderVideo(j)).then(
        b => { if (job === j) { made = b; madeKey = k; job = null; if (!waiting) paintControls(); } return b; },
        e => { if (job === j) job = null; throw e; });
      return j.promise;
    }
    function plan() {
      clearTimeout(prepT);
      if (!sheet.classList.contains('open') || !master) return;
      prepT = setTimeout(() => { if (sheet.classList.contains('open')) render().catch(() => {}); }, 900);
    }
    async function renderVideo(j) {
      const f = st8.f, [w, h] = FMT[f], top = topOf(f), name = st8.name, A = st8.a, B = st8.b;
      const MB = await import(LIB);
      const input = new MB.Input({ formats: MB.ALL_FORMATS, source: new MB.BlobSource(master) });
      const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MB.BufferTarget() });
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d', { willReadFrequently: true });
      const D = B - A, t0v = { v: null }, t0a = { v: null };
      const rel = (ref, ts) => { if (ref.v === null) ref.v = ts; return ts - ref.v; };
      const conv = await MB.Conversion.init({ input, output, showWarnings: false,
        trim: { start: A, end: B },
        video: { codec: 'avc', bitrate: MB.QUALITY_HIGH, forceTranscode: true, processedWidth: w, processedHeight: h,
          process: smp => {
            const t = rel(t0v, smp.timestamp), out = fadeOut(t, D);
            x.globalAlpha = 1; smp.draw(x, 0, top, w, h, 0, 0, w, h);
            if (name) mark(x, w, h, 1, ease(t / NAME_IN));
            if (t < FADE_IN) veil(x, w, h, 1 - ease(t / FADE_IN));
            if (out > 0) veil(x, w, h, out);
            return cv;
          } },
        audio: sound(MB, D) });
      if (!conv.isValid) throw new Error('conversion not possible');
      conv.onProgress = p => { if (job === j && waiting) go.textContent = `preparing ${Math.round(p * 100)}%`; };
      j.conv = conv; await conv.execute();
      return new Blob([output.target.buffer], { type: 'video/mp4' });
    }
    const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
    async function deliver() {
      if (busy) return; busy = true; waiting = true;
      let msg = '';
      try {
        const fresh = !(made && madeKey === key());
        let b; const k0 = key();
        try { b = await render(); if (key() !== k0) return; }
        catch (e) {
          if (key() !== k0 || !sheet.classList.contains('open')) return;   // cambiato o chiuso nel frattempo
          if (st8.audio) { msg = 'this browser cannot keep the sound alone'; return; }
          b = master; msg = 'this browser can only keep the full vertical video';
        }
        const ext = b.type === 'audio/wav' ? 'wav' : b.type.startsWith('video/mp4') ? 'mp4' : 'webm';
        const file = new File([b], `aska-garden-${st8.audio ? 'audio' : st8.f}-${stamp()}.${ext}`, { type: b.type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file] }); }
          catch (e) {                                  // rifiutato perche' e' passato troppo tempo dal tocco: basta toccare di nuovo
            if (!(e && e.name === 'AbortError') && fresh) msg = 'ready: tap share again';
          }
        } else {
          const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = file.name;
          document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 60000);
          msg = 'saved';
        }
      } finally { busy = false; waiting = false; paintControls(); if (msg) hint.textContent = msg; }
    }

    // gesti nel pannello
    figs.forEach(fg => {
      const c = fg.querySelector('canvas');
      let drag = null;
      c.addEventListener('pointerdown', e => {
        st8.f = fg.dataset.f; paintControls();
        if (st8.f === 'story' || st8.f === 'audio') return;
        drag = { y: e.clientY, v: st8.y[st8.f] }; c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (!drag) return;
        const span = c.clientHeight * (H - FMT[st8.f][1]) / FMT[st8.f][1];   // quanto si puo' spostare, in pixel del riquadro
        st8.y[st8.f] = Math.min(1, Math.max(0, drag.v - (e.clientY - drag.y) / Math.max(1, span)));
        paintControls();
      });
      c.addEventListener('pointerup', () => { drag = null; });
      fg.querySelector('figcaption').addEventListener('click', () => { st8.f = fg.dataset.f; paintControls(); });
    });
    let hold = -1;
    const tAt = e => { const r = tl.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * dur; };
    tl.addEventListener('pointerdown', e => {
      const t = tAt(e);
      hold = e.target.tagName === 'U' ? +e.target.dataset.h : (Math.abs(t - st8.a) < Math.abs(t - st8.b) ? 0 : 1);
      tl.setPointerCapture(e.pointerId); tl.dispatchEvent(new PointerEvent('pointermove', e));
    });
    tl.addEventListener('pointermove', e => {
      if (hold < 0 || !dur) return;
      const t = tAt(e), gap = Math.min(3, dur);       // almeno 3 secondi
      if (hold === 0) st8.a = Math.min(t, st8.b - gap); else st8.b = Math.max(t, st8.a + gap);
      vid.currentTime = hold === 0 ? st8.a : Math.max(st8.a, st8.b - 1.5);
      paintControls();
    });
    tl.addEventListener('pointerup', () => { hold = -1; });
    sheet.addEventListener('click', e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'close') closePanel();
      if (a === 'name') { st8.name = !st8.name; paintControls(); }
      if (a === 'sound') { vid.muted = !vid.muted; paintControls(); }
      if (a === 'go') deliver();
    });
    addEventListener('resize', () => { if (sheet.classList.contains('open')) sizePreviews(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && sheet.classList.contains('open')) closePanel(); });

    btn.addEventListener('click', () => { if (!slots.length && !master) return; finalize(); openPanel(); });

    if (!setup() && g.onAudio) g.onAudio(() => setup());
    return { share: () => btn.click(), state: st8, deliver, close: closePanel, type, get master() { return master; }, get seconds() { return slots.reduce((m, s) => Math.max(m, age(s)), 0) / 1000; }, get live() { return live; } };
  }
  window.AskaRec = { attach, pickType };
})();
