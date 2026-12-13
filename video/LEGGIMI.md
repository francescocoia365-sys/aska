Salvataggio del giardino come video per Instagram (storie, reel).

- `registra.js`: modulo unico, non tocca il giardino. Uso: dopo aver creato `window.askaGarden`,
  includere `../video/registra.js` e chiamare `AskaRec.attach(window.askaGarden)`.
- Contratto del giardino: `askaGarden = { canvas, ctx, out, onAudio(cb), alwaysDraw }`
  (canvas WebGL con `preserveDrawingBuffer: true`; `out` = ultimo nodo prima di `ctx.destination`;
  `ctx` e `out` possono arrivare dopo il primo tocco; con `alwaysDraw` il giardino disegna ogni frame).
- Cosa fa (richieste di Francesco del 13.12: niente "record", la parola e' "share"): registra da solo dal primo suono;
  la parola "share" (classe .arec) compare col primo suono; un tocco chiude il pezzo e mostra story / post / square
  (9:16, 4:5, 1:1; chiesto da Francesco il 13.12). story condivide subito; post e square vengono ritagliati al centro
  nel browser con mediabunny (lib/, caricata solo allora, WebCodecs, audio copiato) e poi si condividono.
  Telefono: foglio di sistema (Instagram storia / reel / post, Salva video); se il browser lo rifiuta (troppo tempo dal
  tocco, succede dopo il ritaglio) compare l'anteprima col suo share. Computer: salva il file.
  Da web non si puo' pubblicare direttamente su Instagram: niente API pubblica per storie e post dal browser.
  Due registrazioni sfalsate di mezzo giro (giro = 60 s, opzione `seconds`): il video dura fra 30 e 60 s,
  o tutto se si e' suonato meno. Nei silenzi (sotto -62 dB per 2,5 s) le registrazioni vanno in pausa.
  Tela 1080x1920 che segue piano la mano, dissolvenza all'inizio e alla fine, "aska matsumiya / askamusic.com" in basso dentro il quadrato centrale (resta in tutti i formati);
  poi anteprima con share (Web Share, su iPhone porta a Instagram / Salva video), save video, close.
- Prova: `prova.html?s=8` (giro di 8 s).
- Formato: mp4 H.264 + AAC su Safari e Chrome; Firefox solo webm.
- `prova.html`: giardino finto WebGL con lo stesso contratto, per provare il modulo da solo.
- Verificato sul giardino vero (giardino/, Chromium senza schermo): 15 s registrati, mp4 1080x1920 H.264, audio delle pietre presente (-24 dB medi, Opus in quel Chromium); anteprima in anteprima-giardino.png.
  Da provare: iPhone Safari e Instagram, sul sito vero in https.
