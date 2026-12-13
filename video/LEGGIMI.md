Salvataggio del giardino come video per Instagram (storie, reel).

- `registra.js`: modulo unico, non tocca il giardino. Uso: dopo aver creato `window.askaGarden`,
  includere `../video/registra.js` e chiamare `AskaRec.attach(window.askaGarden)`.
- Contratto del giardino: `askaGarden = { canvas, ctx, out, onAudio(cb), alwaysDraw }`
  (canvas WebGL con `preserveDrawingBuffer: true`; `out` = ultimo nodo prima di `ctx.destination`;
  `ctx` e `out` possono arrivare dopo il primo tocco; con `alwaysDraw` il giardino disegna ogni frame).
- Cosa fa: parola "record" in basso a destra (dopo il primo tocco), tela 1080x1920 che segue piano la mano,
  dissolvenza in entrata e in uscita, "aska matsumiya / askamusic.com" in fondo, massimo 15 s;
  poi anteprima con share (Web Share, su iPhone porta a Instagram / Salva video), save video, record again.
- Formato: mp4 H.264 + AAC su Safari e Chrome; Firefox solo webm.
- `prova.html`: giardino finto WebGL con lo stesso contratto, per provare il modulo da solo.
- Verificato sul giardino vero (giardino/, Chromium senza schermo): 15 s registrati, mp4 1080x1920 H.264, audio delle pietre presente (-24 dB medi, Opus in quel Chromium); anteprima in anteprima-giardino.png.
  Da provare: iPhone Safari e Instagram, sul sito vero in https.
