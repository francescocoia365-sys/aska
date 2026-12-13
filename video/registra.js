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
  const W = 1080, H = 1920, FPS = 30, SEG = 60, FADE = 0.5;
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
    sheet.innerHTML = `<div class="fm">${['story', 'post', 'square'].map(f => `<figure data-f="${f}"><canvas></canvas><figcaption>${f}</figcaption></figure>`).join('')}</div>
      <div class="tl"><i></i><b></b><u data-h="0"></u><u data-h="1"></u><s></s></div>
      <div class="row"><span class="t"></span><button data-a="name" title="name and site on the video">name</button><button data-a="sound" title="listen while you choose">sound</button></div>
      <div class="row"><button class="go" data-a="go">share</button><button data-a="close">close</button></div>
      <div class="hint"></div>`;
    document.body.appendChild(sheet);
    const vid = document.createElement('video'); vid.playsInline = true; vid.muted = true; vid.preload = 'auto';

    // tela verticale
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const c2 = tela.getContext('2d');
    const bg = o.bg || getComputedStyle(document.body).backgroundColor || '#ecebe6';
    const ink = getComputedStyle(document.body).color || '#2a2826';
    const fam = getComputedStyle(document.body).fontFamily || 'sans-serif';   // la scritta nel video usa il carattere della pagina
    let focus = null, fx = 0.5, fy = 0.5, raf = 0, prevAlways = false;
    let ms = null, dest = null, an = null, abuf = null;
    let slots = [], live = false, quietFor = 0, fadeEnd = 0, fadeIn = 0, exporting = false;

    window.addEventListener('pointermove', e => { const r = g.canvas.getBoundingClientRect(); focus = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, { passive: true });

    function draw(now) {
      const src = g.canvas, sw = src.width, sh = src.height;
      if (focus) { fx += (focus[0] - fx) * 0.025; fy += (focus[1] - fy) * 0.025; }   // il riquadro segue la mano, piano
      const s = Math.max(W / sw, H / sh), cw = W / s, ch = H / s;
      const sx = Math.min(Math.max(fx * sw - cw / 2, 0), sw - cw), sy = Math.min(Math.max(fy * sh - ch / 2, 0), sh - ch);
      c2.globalAlpha = 1; c2.fillStyle = bg; c2.fillRect(0, 0, W, H);
      c2.drawImage(src, sx, sy, cw, ch, 0, 0, W, H);
      const a = Math.max(fadeIn ? 1 - (now - fadeIn) / (FADE * 1000) : 0, fadeEnd ? 1 - (fadeEnd - now) / (FADE * 1000) : 0);
      if (a > 0) { c2.globalAlpha = Math.min(1, a); c2.fillStyle = bg; c2.fillRect(0, 0, W, H); }
    }
    function loop(now) { draw(now); raf = requestAnimationFrame(loop); }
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
      if (!slots.length) { fadeIn = performance.now(); slots.push(newSlot()); }
      else slots.forEach(sl => { if (sl.rec.state === 'paused') sl.rec.resume(); if (sl.pausedAt) { sl.paused += performance.now() - sl.pausedAt; sl.pausedAt = 0; } });
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function sleep() {
      live = false; ui.classList.remove('live');
      slots.forEach(sl => { if (sl.rec.state === 'recording') { sl.rec.pause(); sl.pausedAt = performance.now(); } });
      cancelAnimationFrame(raf); g.alwaysDraw = prevAlways;
    }

    // --- share: un tocco chiude il pezzo e apre il pannello; li' si sceglie il formato e lo si regola
    const FMT = { story: [1080, 1920], post: [1080, 1350], square: [1080, 1080] };
    const st8 = { f: 'story', y: { story: 0.5, post: 0.5, square: 0.5 }, a: 0, b: 0, name: true };  // y = dove sta il ritaglio (0 su, 1 giu')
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
      if (!live) { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); }
      fadeEnd = performance.now() + FADE * 1000;     // dissolvenza nel fondo, poi si chiude il file
      ready = new Promise(ok => setTimeout(() => {
        keep.rec.onstop = () => {
          master = new Blob(keep.chunks, { type: type.split(';')[0] });
          fadeEnd = 0; fadeIn = 0; exporting = false; live = false; quietFor = 0;
          cancelAnimationFrame(raf); raf = 0; g.alwaysDraw = prevAlways;
          ui.classList.remove('live');
          window.dispatchEvent(new CustomEvent('askarec', { detail: { blob: master, type, seconds: keepS } }));
          ok(master);
        };
        keep.rec.stop();
      }, FADE * 1000 + 60));
      return ready;
    }

    // la scritta: piccola, in basso, dentro il formato scelto
    function mark(ctx, w, h, k) {
      ctx.save(); ctx.fillStyle = ink; ctx.textAlign = 'center';
      ctx.globalAlpha = .78; ctx.font = `300 ${34 * k}px ${fam}`; ctx.fillText(o.mark, w / 2, h - (h > w * 1.5 ? 330 : 120) * k);
      ctx.globalAlpha = .45; ctx.font = `300 ${26 * k}px ${fam}`; ctx.fillText(o.url, w / 2, h - (h > w * 1.5 ? 290 : 80) * k);
      ctx.restore();
    }
    const topOf = f => Math.round((H - FMT[f][1]) * st8.y[f]);

    // anteprime vive: un solo video, disegnato nei tre riquadri
    function sizePreviews() {
      const vw = Math.min(innerWidth * 0.86, 760), vh = innerHeight * (innerWidth < 760 ? 0.34 : 0.44);
      const sum = FMT.story[0] / FMT.story[1] + FMT.post[0] / FMT.post[1] + 1;      // larghezze a parita' di altezza
      const h = Math.min(vh, (vw - 2 * 28) / sum), d = devicePixelRatio || 1;
      figs.forEach(fg => {
        const [w0, h0] = FMT[fg.dataset.f], c = fg.querySelector('canvas'), hh = h, cw = hh * w0 / h0;   // stessa altezza per tutti
        c.style.width = cw + 'px'; c.style.height = hh + 'px'; c.width = Math.round(cw * d); c.height = Math.round(hh * d);
        c.classList.toggle('drag', fg.dataset.f !== 'story');
      });
    }
    function paintPreviews() {
      if (vid.readyState >= 2) {
        if (vid.currentTime >= st8.b - 0.05 || vid.currentTime < st8.a - 0.3) vid.currentTime = st8.a;   // gira dentro inizio / fine
        figs.forEach(fg => {
          const f = fg.dataset.f, c = fg.querySelector('canvas'), x = c.getContext('2d'), [w, h] = FMT[f], k = c.width / w;
          x.drawImage(vid, 0, topOf(f), w, h, 0, 0, c.width, c.height);
          if (st8.name) mark(x, c.width, c.height, k);
        });
      }
      const t = (vid.currentTime - 0) / (dur || 1);
      tl.querySelector('s').style.left = (t * 100) + '%';
      praf = requestAnimationFrame(paintPreviews);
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
      go.textContent = canFiles() ? 'share' : 'save';
      hint.textContent = st8.f === 'story' ? '' : 'drag the picture to frame it';
      if (key() !== madeKey) made = null;
    }
    const key = () => [st8.f, topOf(st8.f), st8.a.toFixed(2), st8.b.toFixed(2), st8.name].join('|');

    async function openPanel() {
      const m = await ready; if (!m) return;
      if (vid.src) URL.revokeObjectURL(vid.src);
      vid.src = URL.createObjectURL(m);
      await new Promise(r => { vid.onloadedmetadata = r; setTimeout(r, 3000); });
      dur = isFinite(vid.duration) && vid.duration > 0 ? vid.duration : await realDuration(m);
      st8.a = 0; st8.b = dur; made = null;
      sizePreviews(); paintControls();
      sheet.classList.add('open'); ui.classList.add('off');
      vid.currentTime = 0; vid.play().catch(() => {});
      cancelAnimationFrame(praf); praf = requestAnimationFrame(paintPreviews);
    }
    async function realDuration(m) {                 // i webm di MediaRecorder a volte non dicono la durata
      vid.currentTime = 1e9; await new Promise(r => { vid.ontimeupdate = r; setTimeout(r, 1500); });
      const d = vid.duration; vid.ontimeupdate = null; vid.currentTime = 0; return isFinite(d) ? d : 30;
    }
    function closePanel() {
      sheet.classList.remove('open'); vid.pause(); cancelAnimationFrame(praf); hint.textContent = '';
      ui.classList.remove('off');                    // al prossimo suono si ricomincia da capo
    }

    // esportazione: ritaglio, inizio / fine, scritta; audio copiato
    async function render() {
      if (made && madeKey === key()) return made;
      const f = st8.f, [w, h] = FMT[f], top = topOf(f), name = st8.name;
      const MB = await import(LIB);
      const input = new MB.Input({ formats: MB.ALL_FORMATS, source: new MB.BlobSource(master) });
      const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MB.BufferTarget() });
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
      const conv = await MB.Conversion.init({ input, output, showWarnings: false,
        trim: { start: st8.a, end: st8.b },
        video: { codec: 'avc', bitrate: MB.QUALITY_HIGH, forceTranscode: true, processedWidth: w, processedHeight: h,
          process: smp => { smp.draw(x, 0, top, w, h, 0, 0, w, h); if (name) mark(x, w, h, 1); return cv; } } });
      if (!conv.isValid) throw new Error('conversion not possible');
      conv.onProgress = p => { go.textContent = `preparing ${Math.round(p * 100)}%`; };
      await conv.execute();
      made = new Blob([output.target.buffer], { type: 'video/mp4' }); madeKey = key();
      return made;
    }
    const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
    async function deliver() {
      if (busy) return; busy = true;
      let msg = '';
      try {
        const fresh = !(made && madeKey === key());
        let b;
        try { b = await render(); }
        catch (e) { b = master; msg = 'this browser can only keep the full vertical video'; }
        const ext = b.type.startsWith('video/mp4') ? 'mp4' : 'webm';
        const file = new File([b], `aska-garden-${st8.f}-${stamp()}.${ext}`, { type: b.type });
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
      } finally { busy = false; paintControls(); if (msg) hint.textContent = msg; }
    }

    // gesti nel pannello
    figs.forEach(fg => {
      const c = fg.querySelector('canvas');
      let drag = null;
      c.addEventListener('pointerdown', e => {
        st8.f = fg.dataset.f; paintControls();
        if (st8.f === 'story') return;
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
