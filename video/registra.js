/* registra.js: salva quello che si fa nel giardino come video verticale 9:16 con audio.
   Uso: AskaRec.attach(window.askaGarden)  (askaGarden = { canvas, ctx, out, onAudio(cb), alwaysDraw })
   Non tocca il giardino: copia il suo canvas su una tela 1080x1920 e ascolta il nodo `out`. */
(function () {
  const W = 1080, H = 1920, FPS = 30, MAX_S = 15, FADE = 0.5;
  // Instagram vuole H.264 + AAC in mp4. Chrome lo fa solo se glielo si chiede col codec;
  // 'video/mp4' nudo in Chromium senza codec proprietari darebbe VP9: lo si accetta solo fuori da Chrome (Safari = H.264).
  const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2',
                 'video/mp4;codecs=avc1', ...(window.chrome ? [] : ['video/mp4']),
                 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const pickType = () => (window.MediaRecorder && TYPES.find(t => MediaRecorder.isTypeSupported(t))) || '';

  const css = `
  .arec{position:fixed;right:48px;bottom:34px;z-index:20;font:300 13px/1 H,'Hanken Grotesk',system-ui,sans-serif;letter-spacing:.03em;color:var(--mute,#87837c);display:flex;align-items:center;gap:10px;user-select:none}
  .arec button{all:unset;cursor:pointer;color:inherit}
  .arec button:hover{color:var(--ink,#2a2826)}
  .arec .dot{width:7px;height:7px;border-radius:50%;border:1px solid currentColor;transition:background .3s}
  .arec.on{color:var(--ink,#2a2826)} .arec.on .dot{background:currentColor;animation:arecp 1.6s ease-in-out infinite}
  .arec svg{width:18px;height:18px;transform:rotate(-90deg)} .arec circle{fill:none;stroke:currentColor;stroke-width:1}
  @keyframes arecp{50%{opacity:.35}}
  .arec-sheet{position:fixed;inset:0;z-index:30;background:color-mix(in srgb,var(--bg,#ecebe6) 92%,transparent);display:flex;align-items:center;justify-content:center;gap:56px;opacity:0;pointer-events:none;transition:opacity .5s;font:300 13px/1.4 H,'Hanken Grotesk',system-ui,sans-serif;color:var(--ink,#2a2826);letter-spacing:.03em}
  .arec-sheet.open{opacity:1;pointer-events:auto}
  .arec-sheet video{height:min(78vh,860px);aspect-ratio:9/16;background:#000;box-shadow:0 30px 80px rgba(42,40,38,.18)}
  .arec-sheet .side{display:flex;flex-direction:column;gap:18px;min-width:180px}
  .arec-sheet .side b{font-weight:300;font-size:28px;margin-bottom:6px}
  .arec-sheet .side span{color:var(--mute,#87837c)}
  .arec-sheet button{all:unset;cursor:pointer} .arec-sheet [hidden]{display:none} .arec-sheet button:hover{text-decoration:underline;text-underline-offset:4px}
  @media (max-width:760px){.arec{right:22px}.arec-sheet{flex-direction:column;gap:22px}.arec-sheet video{height:62vh}.arec-sheet .side{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:22px;min-width:0}.arec-sheet .side b,.arec-sheet .side span.note{display:none}}`;

  function attach(g, opt = {}) {
    const o = Object.assign({ seconds: MAX_S, mark: 'aska matsumiya', url: 'askamusic.com', bg: null }, opt);
    const type = pickType();
    if (!type || !HTMLCanvasElement.prototype.captureStream) return null;  // browser senza registrazione: niente tasto
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    const ui = document.createElement('div'); ui.className = 'arec';
    ui.innerHTML = `<button aria-label="record a video of the garden"><span class="lab">record</span></button>
      <svg viewBox="0 0 18 18" hidden><circle cx="9" cy="9" r="8" opacity=".25"/><circle class="p" cx="9" cy="9" r="8" stroke-dasharray="50.27" stroke-dashoffset="50.27"/></svg><span class="dot"></span>`;
    document.body.appendChild(ui);
    const btn = ui.querySelector('button'), lab = ui.querySelector('.lab'), ring = ui.querySelector('svg'), prog = ui.querySelector('.p');

    const sheet = document.createElement('div'); sheet.className = 'arec-sheet';
    sheet.innerHTML = `<video playsinline loop muted></video><div class="side"><b>your garden</b>
      <span class="note">vertical, ${o.seconds} seconds at most.<br>for stories and reels.</span>
      <button data-a="share">share</button><button data-a="save">save video</button><button data-a="sound">sound on</button>
      <button data-a="again">record again</button><button data-a="close">close</button></div>`;
    document.body.appendChild(sheet);
    const vid = sheet.querySelector('video');

    // tela verticale
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const c2 = tela.getContext('2d');
    const bg = o.bg || getComputedStyle(document.body).backgroundColor || '#ecebe6';
    const ink = getComputedStyle(document.body).color || '#2a2826';
    const fam = getComputedStyle(document.body).fontFamily || 'sans-serif';   // la scritta nel video usa il carattere della pagina
    let focus = null, fx = 0.5, fy = 0.5, rec = null, chunks = [], t0 = 0, raf = 0, stopAt = 0, blob = null, prevAlways = false;

    // il riquadro segue la mano, lentamente
    window.addEventListener('pointermove', e => { const r = g.canvas.getBoundingClientRect(); focus = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, { passive: true });

    function frame() {
      const src = g.canvas, sw = src.width, sh = src.height;
      if (focus) { fx += (focus[0] - fx) * 0.025; fy += (focus[1] - fy) * 0.025; }
      const s = Math.max(W / sw, H / sh);           // cover
      const cw = W / s, ch = H / s;                  // pezzo di sorgente visibile
      const sx = Math.min(Math.max(fx * sw - cw / 2, 0), sw - cw), sy = Math.min(Math.max(fy * sh - ch / 2, 0), sh - ch);
      c2.globalAlpha = 1; c2.fillStyle = bg; c2.fillRect(0, 0, W, H);
      c2.drawImage(src, sx, sy, cw, ch, 0, 0, W, H);
      c2.fillStyle = ink; c2.globalAlpha = .78; c2.textAlign = 'center';
      c2.font = '300 34px ' + fam; c2.fillText(o.mark, W / 2, H - 150);
      c2.globalAlpha = .45; c2.font = '300 26px ' + fam; c2.fillText(o.url, W / 2, H - 106);
      const t = (performance.now() - t0) / 1000, left = (stopAt - performance.now()) / 1000;
      const a = Math.max(0, 1 - t / FADE, stopAt ? 1 - left / FADE : 0);   // dissolvenza dal fondo all'inizio e alla fine
      if (a > 0) { c2.globalAlpha = Math.min(1, a); c2.fillStyle = bg; c2.fillRect(0, 0, W, H); }
      prog.style.strokeDashoffset = 50.27 * (1 - Math.min(1, t / o.seconds));
      if (!stopAt && t >= o.seconds - FADE) stop();
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (!g.ctx || !g.out) return;                  // l'audio parte col primo tocco
      if (g.ctx.state === 'suspended') g.ctx.resume();
      const dest = g.ctx.createMediaStreamDestination();
      g.out.connect(dest);
      const vs = tela.captureStream(FPS);
      const ms = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]);
      chunks = []; blob = null; stopAt = 0; t0 = performance.now();
      prevAlways = !!g.alwaysDraw; g.alwaysDraw = true;
      fx = 0.5; fy = 0.5;
      frame();
      rec = new MediaRecorder(ms, { mimeType: type, videoBitsPerSecond: 8e6, audioBitsPerSecond: 192e3 });
      rec.ondataavailable = e => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        cancelAnimationFrame(raf); g.alwaysDraw = prevAlways;
        try { g.out.disconnect(dest); } catch (_) {}
        ms.getTracks().forEach(t => t.stop());
        blob = new Blob(chunks, { type: type.split(';')[0] });
        ui.classList.remove('on'); ring.hidden = true; lab.textContent = 'record';
        vid.src = URL.createObjectURL(blob); vid.muted = true; vid.play().catch(() => {});
        sheet.querySelector('[data-a=sound]').textContent = 'sound on';
        sheet.querySelector('[data-a=share]').hidden = !canShare();
        sheet.classList.add('open');
        window.dispatchEvent(new CustomEvent('askarec', { detail: { blob, type } }));
      };
      rec.start(250);
      ui.classList.add('on'); ring.hidden = false; lab.textContent = 'stop';
    }
    function stop() {                                // finisce dopo la dissolvenza
      if (!rec || stopAt) return;
      stopAt = performance.now() + FADE * 1000;
      setTimeout(() => rec && rec.state !== 'inactive' && rec.stop(), FADE * 1000 + 60);
    }
    const ext = () => (type.startsWith('video/mp4') ? 'mp4' : 'webm');
    const file = () => new File([blob], `aska-garden-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}.${ext()}`, { type: blob.type });
    const canShare = () => !!(navigator.canShare && blob && navigator.canShare({ files: [file()] }));

    btn.addEventListener('click', () => (rec && rec.state === 'recording' ? stop() : start()));
    sheet.addEventListener('click', async e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      if (a === 'close' || a === 'again') { sheet.classList.remove('open'); vid.pause(); if (a === 'again') start(); }
      if (a === 'sound') { vid.muted = !vid.muted; e.target.textContent = vid.muted ? 'sound on' : 'sound off'; }
      if (a === 'save') { const l = document.createElement('a'); l.href = vid.src; l.download = file().name; l.click(); }
      if (a === 'share') { try { await navigator.share({ files: [file()], title: 'garden', text: o.url }); } catch (_) {} }
    });
    // il tasto si vede solo quando c'e' l'audio
    ui.style.visibility = g.ctx ? 'visible' : 'hidden';
    if (g.onAudio) g.onAudio(() => { ui.style.visibility = 'visible'; });
    return { start, stop, type, get blob() { return blob; } };
  }
  window.AskaRec = { attach, pickType };
})();
