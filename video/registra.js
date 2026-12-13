/* registra.js: il giardino si registra da solo dal primo suono; "share" fa scegliere story (9:16), post (4:5) o square (1:1)
   e poi condivide (telefono: foglio di sistema con Instagram) o salva (computer)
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
  .arec .fmts{display:none;gap:16px} .arec.pick .fmts{display:flex} .arec.pick button.main{opacity:.45}
  @keyframes arecp{50%{opacity:.25}}
  .arec-sheet{position:fixed;inset:0;z-index:30;background:color-mix(in srgb,var(--bg,#ecebe6) 92%,transparent);display:flex;align-items:center;justify-content:center;gap:56px;opacity:0;pointer-events:none;transition:opacity .5s;font:300 13px/1.4 H,'Hanken Grotesk',system-ui,sans-serif;color:var(--ink,#2a2826);letter-spacing:.03em}
  .arec-sheet.open{opacity:1;pointer-events:auto}
  .arec-sheet video{height:min(78vh,860px);aspect-ratio:9/16;background:#000;box-shadow:0 30px 80px rgba(42,40,38,.18)}
  .arec-sheet .side{display:flex;flex-direction:column;gap:18px;min-width:180px}
  .arec-sheet .side b{font-weight:300;font-size:28px;margin-bottom:6px}
  .arec-sheet .side span{color:var(--mute,#87837c)}
  .arec-sheet button{all:unset;cursor:pointer} .arec-sheet [hidden]{display:none}
  .arec-sheet button:hover{text-decoration:underline;text-underline-offset:4px}
  @media (max-width:760px){.arec{right:22px}.arec-sheet{flex-direction:column;gap:22px}.arec-sheet video{height:62vh}.arec-sheet .side{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:22px;min-width:0}.arec-sheet .side b,.arec-sheet .side span.note{display:none}}`;

  function attach(g, opt = {}) {
    const o = Object.assign({ seconds: SEG, mark: 'aska matsumiya', url: 'askamusic.com', bg: null }, opt);
    const type = pickType();
    if (/[?&]norec\b/.test(location.search)) return null;          // ?norec = sito senza video, per capire se un problema dipende da qui
    if (!type || !HTMLCanvasElement.prototype.captureStream) return null;  // browser senza registrazione: niente tasto
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const ui = document.createElement('div'); ui.className = 'arec off';
    ui.innerHTML = `<span class="dot"></span><button class="main" aria-label="share a video of what you played">share</button>` +
      `<span class="fmts"><button data-f="story">story</button><button data-f="post">post</button><button data-f="square">square</button></span>`;
    document.body.appendChild(ui);
    const btn = ui.querySelector('button.main');

    const sheet = document.createElement('div'); sheet.className = 'arec-sheet';
    sheet.innerHTML = `<video playsinline loop muted></video><div class="side"><b>your garden</b>
      <span class="note">what you just played.</span>
      <button data-a="share">share</button><button data-a="save">save video</button><button data-a="sound">sound on</button>
      <button data-a="close">close</button></div>`;
    document.body.appendChild(sheet);
    const vid = sheet.querySelector('video');

    // tela verticale
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const c2 = tela.getContext('2d');
    const bg = o.bg || getComputedStyle(document.body).backgroundColor || '#ecebe6';
    const ink = getComputedStyle(document.body).color || '#2a2826';
    const fam = getComputedStyle(document.body).fontFamily || 'sans-serif';   // la scritta nel video usa il carattere della pagina
    let focus = null, fx = 0.5, fy = 0.5, raf = 0, blob = null, prevAlways = false;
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
      c2.fillStyle = ink; c2.globalAlpha = .78; c2.textAlign = 'center';
      c2.font = '300 34px ' + fam; c2.fillText(o.mark, W / 2, H / 2 + 440);   // dentro il quadrato centrale: resta in story, post e square
      c2.globalAlpha = .45; c2.font = '300 26px ' + fam; c2.fillText(o.url, W / 2, H / 2 + 480);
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

    // --- share: un tocco chiude il pezzo e mostra i formati; la scelta condivide (telefono) o salva (computer)
    const FMT = { story: null, post: [1080, 1350], square: [1080, 1080] };    // story = la tela cosi' com'e', 9:16
    let master = null, ready = null, fmtNow = 'story';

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

    async function crop(fmt, onP) {                  // post e square: ritaglio al centro, audio copiato com'e'
      const [w, h] = FMT[fmt];
      const MB = await import(LIB);
      const input = new MB.Input({ formats: MB.ALL_FORMATS, source: new MB.BlobSource(master) });
      const output = new MB.Output({ format: new MB.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MB.BufferTarget() });
      const conv = await MB.Conversion.init({ input, output, showWarnings: false,
        video: { crop: { left: 0, top: Math.round((H - h) / 2), width: w, height: h }, codec: 'avc', bitrate: MB.QUALITY_HIGH } });
      if (!conv.isValid) throw new Error('conversion not possible');
      conv.onProgress = p => onP(p);
      await conv.execute();
      return new Blob([output.target.buffer], { type: 'video/mp4' });
    }

    async function choose(fmt) {
      fmtNow = fmt; showPick(false);
      const m = await ready; if (!m) return;
      if (fmt === 'story') blob = m;
      else {
        try { blob = await crop(fmt, p => { btn.textContent = `preparing ${Math.round(p * 100)}%`; }); }
        catch (e) { blob = m; fmtNow = 'story'; flash('only story here'); }  // browser senza WebCodecs: resta il 9:16
        btn.textContent = 'share';
      }
      if (vid.src) URL.revokeObjectURL(vid.src);
      vid.src = URL.createObjectURL(blob);
      vid.style.aspectRatio = fmtNow === 'story' ? '9/16' : FMT[fmtNow].join('/');
      deliver();
    }
    // dove si puo' condividere un file si apre il foglio del sistema (Instagram: storia, reel, post; Salva video...);
    // se il browser lo rifiuta (troppo tempo dal tocco, es. dopo il ritaglio) compare l'anteprima col suo "share"
    async function deliver() {
      if (canShare()) {
        try { await navigator.share({ files: [file()] }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
        openSheet(); return;
      }
      save(); flash('saved');
    }
    function openSheet() {
      vid.muted = true; vid.play().catch(() => {});
      sheet.querySelector('[data-a=sound]').textContent = 'sound on';
      sheet.querySelector('[data-a=share]').hidden = !canShare();
      sheet.classList.add('open');
    }
    function showPick(on) { ui.classList.toggle('pick', on); }
    function save() { const l = document.createElement('a'); l.href = vid.src; l.download = file().name; document.body.appendChild(l); l.click(); l.remove(); }
    function flash(w) { btn.textContent = w; setTimeout(() => { btn.textContent = 'share'; }, 2200); }
    const ext = () => (blob.type.startsWith('video/mp4') ? 'mp4' : 'webm');
    const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`; };
    const file = () => new File([blob], `aska-garden-${fmtNow}-${stamp()}.${ext()}`, { type: blob.type });
    const canShare = () => !!(navigator.canShare && blob && navigator.canShare({ files: [file()] }));

    btn.addEventListener('click', () => {
      if (ui.classList.contains('pick')) { showPick(false); return; }
      if (!slots.length && !master) return;
      finalize(); showPick(true);                    // il file si chiude mentre si sceglie
    });
    ui.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => choose(b.dataset.f)));
    sheet.addEventListener('click', async e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'close') { sheet.classList.remove('open'); vid.pause(); }   // al prossimo suono si ricomincia da capo
      if (a === 'sound') { vid.muted = !vid.muted; e.target.textContent = vid.muted ? 'sound on' : 'sound off'; }
      if (a === 'save') save();
      if (a === 'share') { try { await navigator.share({ files: [file()] }); } catch (_) {} }
    });

    if (!setup() && g.onAudio) g.onAudio(() => setup());
    return { share: () => btn.click(), choose, type, get blob() { return blob; }, get seconds() { return slots.reduce((m, s) => Math.max(m, age(s)), 0) / 1000; }, get live() { return live; } };
  }
  window.AskaRec = { attach, pickType };
})();
