Salvataggio del giardino come video per Instagram (storie, reel).

- `registra.js`: modulo unico, non tocca il giardino. Uso: dopo aver creato `window.askaGarden`,
  includere `../video/registra.js` e chiamare `AskaRec.attach(window.askaGarden)`.
- Veduta verticale (chiesta da Francesco il 13.12: nel video devono vedersi tutti gli elementi, non un taglio centrale):
  se esiste `askaGarden.portrait` (canvas 9:16, es. 720x1280, col giardino ricomposto in verticale e aggiornato mentre
  `alwaysDraw` e' vero) il video registra quello a tutto schermo; se manca vale il quadro centrale.
- Contratto del giardino: `askaGarden = { canvas, ctx, out, onAudio(cb), alwaysDraw }`
  (canvas WebGL con `preserveDrawingBuffer: true`; `out` = ultimo nodo prima di `ctx.destination`;
  `ctx` e `out` possono arrivare dopo il primo tocco; con `alwaysDraw` il giardino disegna ogni frame).
- Cosa fa (richieste di Francesco del 13.12: niente "record", la parola e' "share"): registra da solo dal primo suono;
  la parola "share" (classe .arec) compare col primo suono; un tocco chiude il pezzo e apre il pannello (chiesto da Francesco
  il 13.12): tre anteprime vive del video vero (story 9:16, post 4:5, square 1:1; si sceglie toccandole), inquadratura
  da trascinare in su / giu' (post e square), riga del tempo con inizio e fine (almeno 3 s), "name" = scritta si' / no,
  "sound" = ascolto nel pannello. "share" (telefono) / "save" (computer) prepara il file con mediabunny (lib/, caricata
  solo allora: WebCodecs, ritaglio + taglio + scritta, audio copiato) e apre il foglio di sistema (Instagram storia /
  reel / post, Salva video). Se il browser lo rifiuta perche' e' passato troppo tempo dal tocco, dice "tap share again".
  Da web non si puo' pubblicare direttamente su Instagram: niente API pubblica per storie e post dal browser.
  Due registrazioni sfalsate di mezzo giro (giro = 60 s, opzione `seconds`): il video dura fra 30 e 60 s,
  o tutto se si e' suonato meno. Nei silenzi (sotto -62 dB per 2,5 s) le registrazioni vanno in pausa.
  Tela 1080x1920 con inquadratura FERMA (13.12, Francesco: il video che si muoveva era "schizofrenico"): su schermo
  verticale il giardino riempie la storia; su schermo largo il centro del giardino e' un quadro 4:5 in mezzo, col colore
  del giardino sopra e sotto (letto dal canvas: segue i cambi di colore). Niente dissolvenza all'inizio (sui social conta
  il primo fotogramma): entra piano solo la scritta; la fine sfuma in 2,4 s, immagine e suono (fatto all'esportazione); ogni fotogramma registrato e' la media degli ultimi 6 (circa 200 ms, come un otturatore lento: `SOFT`), cosi' i movimenti rapidi si ammorbidiscono, scritta "aska matsumiya / askamusic.com" aggiunta solo all'esportazione, in basso nel formato scelto;
  poi anteprima con share (Web Share, su iPhone porta a Instagram / Salva video), save video, close.
- Prova: `prova.html?s=8` (giro di 8 s).
- Formato: mp4 H.264 + AAC su Safari e Chrome; Firefox solo webm.
- `prova.html`: giardino finto WebGL con lo stesso contratto, per provare il modulo da solo.
- Verificato sul giardino vero (giardino/, Chromium senza schermo): 15 s registrati, mp4 1080x1920 H.264, audio delle pietre presente (-24 dB medi, Opus in quel Chromium); anteprima in anteprima-giardino.png.
  Da provare: iPhone Safari e Instagram, sul sito vero in https.

- "audio" e' la quarta scelta accanto a story / post / square (chiesto da Francesco il 13.12: come voce fra le regolazioni non si capiva): riquadro con la forma del suono a righe sottili (`paintWave`, `readPeaks`), salva solo il suono in wav (pcm 16 bit), stesso inizio / fine e stessa sfumatura del video (`st8.f === "audio"`, `renderAudio()`).
- Il file si prepara da solo 0,9 s dopo l'ultima regolazione del pannello (`plan`, `render` con un lavoro alla volta, il precedente si annulla): al tocco su share e' gia' pronto, e sul telefono il foglio di condivisione si apre subito. Ingresso dolce di 1 s, immagine e suono (`FADE_IN`, `SND_IN`), chiesto da Francesco il 13.12.
