La landing "giardino": un giardino secco giapponese visto dall'alto (sabbia rastrellata, isole di muschio,
sette pietre, bordo di ciottoli scuri). Tenendo premuta una pietra suona una ciotola di cristallo di Aska
e la sabbia intorno si muove col volume vero del suono.

- `index.html`: tutto in un file (WebGL, un solo canvas `#room`). "Enter" porta a `../works/`.
- `audio/<nota>_<take>.mp3`: i 14 campioni LongRubber (C..B, due take), ricavati dagli originali su Dropbox
  (`Aska Matsumiya - Website/01 Samples`, non toccati): solo la parte tenuta (19-26 s), mono, 64 kbps,
  volumi pareggiati (+4..+18 dB), dissolvenza finale. I `fetch` vogliono http(s): da `file://` non suona.
- Suono: entra in 0,8 s, tenendo premuto l'altra take entra sotto prima che finisca, al rilascio sfuma
  piano (costante 2,6 s) e la sabbia continua a muoversi finche' si sente. Tasti 1-8 = le pietre, 9 = pioggia, 0 = ocean drum.
- Per il video: `window.askaGarden = { canvas, ctx, out, onAudio(cb), alwaysDraw }`, agganciato a
  `../video/registra.js` in fondo alla pagina; la parola "record" e' spostata in basso al centro
  (in basso a destra c'e' "Enter").
- Verificato: Chromium senza schermo, desktop e telefono, nessun errore, 14 campioni decodificati,
  livello che sale tenendo premuto. Non ascoltato; da provare su telefono vero.

Aggiornamento 13.12.2026 (chiesto da Francesco: piu' minimale, e deve essere LA landing del sito):
la pagina e' ora `../index.html` (radice); `giardino/index.html` rimanda li', qui restano i campioni.
Via muschio, bordo e granito: sabbia e sette ciottoli lisci. Cinque proposte da scegliere, parole in alto
(o `?v=1..5`, tasti q w e r t): still, rings, raked, night, paper (`LOOKS` nel codice). Scelta una, le parole in alto spariscono.

Aggiornamento 13.12.2026, secondo: la landing e' la proposta 5 "paper" (scelta da Francesco; le altre con `?looks`).
- Catena della pioggia: catena dall'alto e vaschetta in alto a sinistra. Un tocco sulla vaschetta (o tasto 9) fa
  piovere, un altro ferma: ogni goccia scende lungo la catena e suona un tuning fork a caso
  (`audio/forks/<nota>_<take>.mp3`, 16 campioni ShortTremoloHits C..B + C alto = `C8`, primi 7 s, mono 64 kbps, picco pareggiato).
- Piu' leggera: una sola lettura della sabbia per pixel (`OES_standard_derivatives`, misurato 3x i fotogrammi nel
  browser senza scheda video), risoluzione al massimo 1,5x, panner `equalpower` al posto di HRTF.
- Tocco: suono e campioni pronti all'apertura della pagina (il primo tocco li sveglia soltanto), attacco 0,35 s,
  zona di tocco di almeno 26 px, niente menu / selezione col dito tenuto.
- 13.12.2026: otto pietre, grandezza secondo l'altezza (la piu' grande = ciotola bassa `audio/L_*.mp3`, poi C..B).
  Le onde sulla sabbia sono la forma d'onda vera di ogni pietra (analizzatore -> texture `uW`, una riga per pietra,
  agganciata al passaggio per lo zero) e si sommano fra loro. Ocean drum: disco sul bordo destro, `audio/ocean.mp3`
  in loop, sale piano tenendo premuto (`OCEAN_MAX` 0,42), resta un po' e scende in circa 10 s.
- 13.12.2026 (dopo): tolto il campione basso `L_*`; la pietra grande e' la ciotola C due ottave sotto (`rate: 0.25`).
  Onde: partono dalla pietra a `SPEED`, ogni anello porta il volume che il suono aveva quando e' partito (storia
  nel canale blu di `uW`, 30 passi al secondo) e si assottiglia allargandosi; al rilascio gli ultimi anelli si
  allontanano e vicino alla pietra torna calma. Ocean drum: solo un cerchio nella sabbia, dentro lo schermo.
- 13.12.2026 (lago): l'ocean drum e' un piccolo lago con tre pietre dentro (onde che ci girano attorno, piu' calmo
  dietro); la catena e' una linea sottile; dove le onde di due pietre si incrociano la sabbia fa un reticolo
  (`cross_` = parte della somma che non e' di nessuna delle due).
- 13.12.2026 (generativo): a ogni visita la disposizione cambia (`seed` a caso, `?seed=N` per riavere lo stesso
  giardino): pietre, catena e lago si spostano solo di poco dalla disposizione composta (Francesco: tutto a caso era troppo);
  non finiscono mai su catena, lago o scritte (`free` in `layout`).
- 13.12.2026 (acqua): il lago e' piatto, con cerchi sottili attorno alle tre pietre e righe di onda quando suona.
  Quattro colori in prova con `?lake=1..4` (`WATERS`: grigio azzurro, chiaro come la carta, inchiostro, sabbia bagnata).
- 13.12.2026 (telefono): in verticale (`tall`, H > 1,15 W) il giardino ha una composizione sua (`p: [x, y]` in
  `PHONE`), meno pietre e piu grandi. Quattro composizioni in prova con `?m=1..4` (Francesco ha scelto la 2, 13.12.2026).
- 13.12.2026 (tocco e telefono): fra due pietre resta sempre almeno `GAP` (0,2 unit) di sabbia: si sceglie lo
  spostamento che lascia piu' respiro e poi le troppo vicine si allontanano (`askaGarden.gap()` per misurarlo).
  Al tocco parte subito un anello veloce (`tapAt`, `uD.x`) e l'onda non aspetta il suono. iPhone muto: `unlock()`
  a ogni gesto (anche touchend), `navigator.audioSession.type = 'playback'` e un <audio> muto in loop per
  l'interruttore del silenzioso. Ocean drum a `OCEAN_MAX` 0,2. Le tre pietre nel lago non suonano: toccate
  cambiano il mare (`SEAS`: grande = scuro e profondo, media = sottile e chiaro, piccola = lento, un'ottava sotto).
- 13.12.2026 (loop): NON si tiene piu' premuto. Un tocco accende il loop di una pietra, un altro lo spegne (come
  lanciare una clip); tenere il dito su una pietra accesa le da' un loop nuovo. Modello: Music for Airports di
  Brian Eno: ogni pietra e' un nastro di lunghezza sua (`LOOPS`, da 6,7 a 19,3 s) con una o due note lunghe e
  tanto silenzio; ogni tanto un loop cambia poco (`evolve`). Note in pentatonica maggiore su tre ottave
  (C grave, C D E G A, C e E un'ottava sopra con `rate: 2`); F e B non si usano piu'. Tasti 1-8 = accendi / spegni.
  Onde del lago: rilievo morbido a cerchi attorno alla pietra piu' vicina, niente linee che si incrociano.
- 13.12.2026: le pietre si possono trascinare (onde e posizione stereo le seguono; un trascinamento non accende ne'
  spegne). Tuning fork della pioggia: solo le note della pentatonica (C D E G A C8), a caso, mai due uguali di fila.
- 13.12.2026 (armonia): spostare una pietra in alto / in basso le cambia la nota di uno scalino alla volta sulla scala
  C D E G A B (`retune`, `semisFor`; la pietra rimpicciolisce salendo), il loop continua con la nota nuova. La
  seconda nota di un loop puo' stare un'ottava o una quinta sopra (`ABOVE`). Tuning fork: tornati B e F, rari.
- 13.12.2026 (motore audio): la pietra bassa faceva confusione (la ciotola C rallentata di due ottave con il suo
  rumore): ora ha campioni suoi `L_1 / L_2.mp3` (la ciotola C un'ottava sotto, 129 Hz, tenuti solo i suoi
  parziali). Tutti i campioni delle pietre ritagliati di nuovo dagli originali (mono 44,1 kHz, stesso volume).
  Catena in `prepare()`: ogni pietra ha il suo livello (`LEVEL`), poi stanza (`impulse`: riverbero lungo e scuro,
  niente bassi), due echi a nastro che si rispondono a sinistra e a destra (1,9 e 2,7 s), taglio sotto 32 Hz,
  compressore leggero e limiter (`out`, dove ascolta il video). Misure su `out`, senza ascolto: pietra bassa sola
  picco -15,9 dB; tutto acceso per 40 s picco -6,3 dB, RMS -20 dB: non satura.
- 13.12.2026 (secondo piano): la musica non si ferma piu' quando la pagina non e' davanti (altra scheda, altra app,
  telefono bloccato). Niente piu' `ctx.suspend()` al cambio di scheda; il battito dei loop (`beat`) arriva da un
  worker, scrive i loop 3 s in anticipo quando la pagina e' nascosta e li' muove anche la pioggia (che di solito
  cade col disegno). Su iPhone serve `navigator.audioSession.type = 'playback'` (Safari 16.4 o piu' nuovo).
  Con tutto spento e pagina nascosta da 40 s il suono si mette a riposo (`napping`) e riparte al ritorno.
  Schermata di blocco e tasti media: `mediaSession` (titolo, pausa, play). Provato solo in simulazione.
- 13.12.2026 (latte): Francesco: "serve la nuova grafica anche sul giardino". Il giardino parla la lingua dei crediti:
  look 7 `Latte`, ora quello di partenza (`?v=5` = la Paper di prima; `?looks` per confrontarli). Nello shader: sabbia
  latte che sfuma al lilla in basso (`uSand2`), velo tenue di strisce orizzontali, ombre viola, pietre nel grigio viola
  del lettering, acqua lilla (`look.water`, `?lake=` vince ancora), catena della pioggia = filo d'oro (`uLine`); tutto
  dietro `uE.w`. Nella pagina (`body.latte`, elementi `.lonly`): Hanken Grotesk minuscolo, "aska matsumiya" in alto a
  sinistra, pillola `credits` in alto a destra, kanji 庭 in contorno (Shippori Mincho) in basso a sinistra, linea
  sottile con la punta d'oro che cresce con le pietre accese (`gold()`), `enter →`. Screenshot: desktop e telefono.
- 13.12.2026 (catena, latte): Francesco: "quasi ci siamo ma ancora un po' AI slop". Nel look Latte la vaschetta e'
  disegnata, non modellata: cerchio a filo (come i contorni del lettering), acqua chiara ferma, niente alone; le gocce
  lasciano cerchi a filo che si allargano; il filo d'oro non ha ombra e finisce in un pallino d'oro; la goccia e' d'oro.
- 13.12.2026 (colore, ocean drum, pietre), chiesto da Francesco. **Colore**: mentre una pietra suona, le strisce del
  velo alla sua altezza prendono in circa un minuto un filo del suo colore (`tintOf` nello shader, uno per pietra;
  `b.tint` in `uL.z`, `TINT` .38, piu' pietre si dividono il colore, non lo sommano) e lo perdono altrettanto piano;
  anche l'acqua (`uKo`). Solo nel look Latte. **Ocean drum**: non si tiene piu' premuto, un tocco sull'acqua lo accende
  o lo spegne (`oceanSet`, `oceanTouch`); acceso e' un loop che entra, resta 4,5-9,5 s, esce e torna dopo 11-23 s,
  ogni onda con un volume diverso (`oceanSwell`, scritto sul nastro dal battito, quindi va anche in secondo piano;
  `OCEAN_MAX` .18). Un tocco su una pietrina del lago cambia il mare, un altro lo ridà. **Pietre**: quella disegnata
  (`sx`, `sy`, `sr`, `press`) segue quella vera con un ritardo morbido (85 ms; grandezza e affondo 300 ms) e il
  trascinamento parte senza scatto.
- 13.12.2026 (veduta verticale per il video), chiesto da Francesco nella chat del video: nel video verticale devono
  vedersi tutti gli elementi, non il taglio centrale dello schermo largo. `askaGarden.portrait` = secondo canvas WebGL
  720x1280 (`UP`, `upMake`, `upright`, stesso shader con `build(g)` e stessa `paint`): il giardino ribaltato sulla
  diagonale (`upX` / `upY`: quel che andava da sinistra a destra va dall'alto in basso), stesso stato, catena dall'alto,
  lago dal basso (`uFlip`). Si disegna solo mentre `alwaysDraw` e' vero, a 30 al secondo; e' `null` su telefono in
  verticale. `alwaysDraw` e' ora un get / set: accenderlo disegna subito la veduta.
- 13.12.2026 (onde di carta), Francesco: le onde, soprattutto della pietra bassa, erano "troppo render 3D" e con glitch;
  le vuole piu' smooth, "piu' carta"; un secondo colore, "sempre un giallo" delicatissimo; le onde che piano piano
  alterano i colori dello sfondo. Fatto: le onde non sono piu' la forma d'onda letta dall'analizzatore (era lei a
  tremare) ma anelli morbidi `sin` con lunghezza dalla nota (`waveLen`, in `uL.w`: do centrale 38 px, pietra bassa 58)
  e fase che cammina a `SPEED` (`uF`); l'ampiezza resta il volume vero di quando l'anello e' partito (`past`, canale
  blu di `uW`). Rilievo trattenuto nel look Latte (`PAPER`: goffratura, niente luci ne' tagli). Ogni anello porta il
  pigmento della sua pietra, che allontanandosi vira al giallo (`ink`, `INK`, `YELLOW`), e cresce col tempo di suono;
  piu' tardi arrivano poche strisce gialle nello sfondo (`uYel`, 45 s).
- 13.12.2026 (colori solo nello sfondo), Francesco: "gli anelli devono essere neutri, non deve provenire nessun colore
  dall'anello"; lo sfondo ha colori che appaiono piano piano piu' cose si accendono: il gradiente viola che c'e' gia',
  poi un gradiente giallo, e dopo un po' il gradiente viene mosso dalle forme d'onda. Fatto: tolti pigmento negli
  anelli e colori per pietra (`tintOf`, `ink`, `b.tint`). `uK` = (viola, giallo, rosa, piega), ognuno lento (18, 30,
  40, 50 s; via in 30 s), guidati da quante cose suonano (pietre + pioggia + mare): viola dalla prima, giallo dalla
  seconda (pieno a quattro), rosa da quattro in su, e le onde spostano il velo su e giu' (`wv`, 38 px al massimo).
  Forza generale `TINT` .55.
- 13.12.2026 (lago, giallo), Francesco: il bordo del lago "da' fastidio, e' un po' cheap" (screenshot: alone scuro
  sfumato intorno, cuciture fra i cerchi); il giallo non si vedeva. Nel look Latte: niente ombra intorno al lago ne'
  sotto le pietrine, colore piatto, bordo netto con una linea a filo (`uStone` .42, come la vaschetta), cerchi fusi
  con `smin` e una fase sola (niente cuciture). Giallo: piu' forte (`.045, .2`), piu' in basso (fino all'80 %), pieno
  gia' con tre cose accese, 22 s.
- 13.12.2026 (guida), chiesto da Francesco: al primo ingresso la gente "non capisce nulla", va presa per mano con
  istruzioni chiare e una grafica pulita, coerente col sito. `#guide` + `GD` / `GUIDE` / `guideTick`: sei passi sugli
  elementi veri (touch a stone, touch another, move a stone, touch the basin, touch the water, keep what you made),
  un cerchio a filo intorno alla cosa da toccare, una scheda accanto (messa dal lato dove copre meno), in basso
  pallini, `next` e `skip the guide`. Ogni passo aspetta che la cosa sia fatta davvero (o `next`). Parte da sola solo
  la prima volta (`localStorage` `aska.guide`); la parola `guide` in alto la riapre, `?guide` la forza, `?noguide` la
  toglie (per le prove). I tocchi passano attraverso la guida.
- 13.12.2026 (guida senza testo), Francesco: "mi piace, proviamo a fare senza testo pero', solo indicazioni visive".
  Tolta la scheda: resta il cerchio a filo, dentro un pallino d'oro che scende e preme come un dito (`.g-tap`,
  `gtap`) e il cerchio risponde con un anello; per spostare, il pallino preme e scivola su e giu' fra due frecce
  (`gdrag`, corsa `--d`); a cosa fatta il cerchio diventa d'oro (`#guide.ok`). In basso pallini, freccia (avanti),
  croce (chiudi). I testi dei passi restano solo per i lettori di schermo (`.g-cap` nascosta). Veduta del video:
  onde piu' lunghe, lente e basse (`uVw`, `UP.calm`).
- 13.12.2026, guida con la mano (chiesta da Francesco: "un indice o una mano stilizzata che ti guida"). Al posto del
  pallino d'oro una mano a filo (`.g-hand`, SVG nel `#guide`, contorno dall'icona "pointer" di Lucide, licenza ISC,
  riempita color latte): arriva da sotto a destra, posa l'indice al centro del cerchio, preme (`ghand`) e il cerchio
  risponde con l'anello; per spostare preme e scivola su e giu' fra le frecce (`ghdrag`); sull'ultimo passo sta sopra
  la parola e la indica dall'alto senza coprirla (`#guide.nodot`, `ghpoint`). Grandezza `--h`: 46 px, 38 sul telefono.
- 13.12.2026, dalla prova di Francesco con Aska. Mano della guida APERTA (contorno dall'icona "hand" di Lucide, ISC):
  posa le dita al centro del cerchio; sull'ultimo passo sta di fianco alla parola e la indica, senza cerchio
  (`#guide.nodot`). "enter" piu' grande (`.latte .br a`, 21-26 px). Tolti il kanji 庭 e "composer" (Aska: confondono;
  resta solo il nome in alto) e con loro il font Shippori Mincho dalla landing. Entrando nei crediti la musica non si
  ferma di colpo: sfuma in 0,9 s insieme alla pagina (`LEAVE`, `body.leaving`), solo se si sente qualcosa; tornando
  indietro col browser il suono torna (`pageshow`).
- 13.12.2026, guida con le scritte (Francesco e Aska: "il tutorial deve avere delle cose scritte"). Ogni passo ha due
  righe in basso a sinistra, dove stavano kanji e "composer" (`.g-cap`, titolo `.g-t` e riga `.g-s`; testi `t` / `s`
  in `GUIDE`, `t2` / `s2` se non c'e' ancora niente da condividere). Il passo dello spostamento dice, con le parole
  di Francesco, "move the stones / to rearrange the sounds." Restano mano, cerchio, pallini, freccia e croce.
  Tuning fork: volume a 0,7 (`FORK_VOL`, circa 3 dB in meno) e gocce piu' rade (una ogni 1,9-4,6 s, prima 1,4-3,3).
- 13.12.2026, sera. Guida: restano titolo e riga sotto (Francesco ha provato "solo la scritta principale", poi
  "mantieni il sub text"); il secondo passo dice che la sabbia mostra la cimatica delle frequenze del suono
  ("the sand shows the cymatics of the sound frequencies."); ultimo passo "share your garden".
  Suono, chiesto da Francesco: (1) le note si evolvono da sole anche a pietre ferme: dopo `WANDER_AFTER` 25 s una
  pietra accesa cambia piu' spesso e ogni tanto una sua nota sale o scende di un gradino della pentatonica, al
  massimo due (`wander`, `drift`, campo `d` di ogni nota del loop); la pietra grande bassa tiene la sua nota.
  (2) Dopo `HARM_AFTER` 70 s di musica il giardino comincia, pianissimo, a seguire il giro di otto accordi che
  Francesco usa in residuo e sul suo sito ("Inverno a Giava": Fmaj7 G6 Em7 Am9 Dm9 G7sus4 Cmaj7/E A7sus4, `CHORDS`,
  un accordo ogni `CHORD_SEC` 22 s): ogni nota che parte puo' posarsi sulla nota dell'accordo piu' vicina (`lean`),
  con probabilita' che sale da 0 a 0,9 in `HARM_RAMP` 240 s; la pietra bassa prende il basso dell'accordo solo
  da 0,45 in su (`BASS_FROM`); anche i tuning fork scelgono fra le note dell'accordo. Se tutto tace il giro si
  dimentica tre volte piu' in fretta di come e' arrivato. I nomi degli accordi non stanno scritti sulla pagina.
  Prove: /tmp `notes1.js` (100 s, le note si spostano), `harm1.js` (eta' forzata: 90 note su 90 sull'accordo).
- 13.12.2026, suono (Francesco: "a volte un po' harsh, un po' boomy, tutto un po' piu' clear, piu' suoni naturali dei
  sample"). Misura prima, tutto acceso: sotto 250 Hz c'era la stessa energia che fra 250 e 1000 Hz. Fatto:
  pietra bassa da 2,1 a 1,7 (`LEVEL`), passa alto a 45 Hz e shelf -2,5 dB sotto 170 Hz sull'uscita, stanza piu'
  corta e leggera (`impulse(6, 4.6)`, ritorno 0,5, mandate 0,4 e 0,2 per la bassa, taglio a 340 Hz), echi piu' bassi
  e tagliati a 420 Hz: i bassi scendono di circa 4 dB, il resto resta. Campioni piu' naturali: nessuna nota oltre
  circa un'ottava sopra la registrazione (`TOP` 2,1), meno ondeggiamento d'intonazione (da 8-12 a 4-6 cent), le note
  suonate piu' in alto sono piu' piano. Niente note a un semitono da una che sta ancora suonando (`ringing`,
  `clash`: fa su mi, si su do battevano). Prove: /tmp `harsh1.js` (spettro e picco all'uscita). Non ascoltato.
- 13.12.2026: l'ultimo passo della guida (la mano accanto a "share") dopo 6 secondi sfuma e la guida si chiude da
  sola (`LAST_STAYS`), chiesto da Francesco: la mano non deve restare li'.
- 13.12.2026, chiesto da Francesco: le scritte della guida piu' lente (un passo fatto resta 3,2 s, `STEP_STAYS`,
  l'ultimo 8 s, `LAST_STAYS`; scritte e cerchio sfumano in 0,9 s). Tuning fork +3 dB (`FORK_VOL` 1) e ogni goccia
  suona in un punto a caso fra sinistra e destra, in binaurale (`chain.ears`: tre panner HRTF a turno, a 1,6 m
  intorno alla catena; meta' delle gocce scivola dall'altra parte in 3,6 s mentre risuona). Prove: /tmp `fork1.js`
  (differenza destra / sinistra da -18 a +21 dB, picco -5,7 dB). Non ascoltato: in cuffia rende di piu'.
- 13.12.2026, chiesto da Francesco (nella chat del video): finita la guida la linea col tratto d'oro in basso
  (`#lbar`) sfuma e non c'e' piu' (si vede solo con la guida aperta, `.latte.guiding #lbar`), e "share" scende
  piano fino alla riga di "enter" (`.latte .arec`: `--drop` 62 px, 100 px sul telefono, 2,2 s). Riaprendo la guida
  tornano su. Prove: /tmp `end1.js` (posizione di share e opacita' della linea dopo la chiusura).
- 13.12.2026, chiesto da Francesco: ocean drum un po' piu' basso (`OCEAN_MAX` da 0,18 a 0,13, circa -3 dB). Non
  ascoltato. "share" nella posizione nuova: provato in Chromium senza schermo prima e dopo lo spostamento
  (/tmp `share3.js`), il pannello si apre uguale; lo spostamento non lo blocca.
- 13.12.2026, click e pop (Francesco: micro glitch, pop, spostare le pietre non era fluido, nota bassa "troppo").
  Registrata l'uscita con `giardino/prove/click.js` e trovate tre cause, tutte salti veri nel suono:
  1. la posizione stereo di una pietra portata saltava a ogni movimento del dito (`place` scriveva il valore di
     colpo) e chi ascolta seguiva il puntatore, quindi ogni tocco o movimento del mouse spostava tutto: un pop a
     ogni passo. Ora ogni pietra ha livello + sinistra / destra suoi (`strip`: gain + StereoPanner) che scivolano
     in 0,09 s, e chi ascolta sta fermo al centro (`moveListener` tolto; tuning fork intorno al centro).
  2. una nota scritta in anticipo sul nastro faceva passare il primo campione a volume pieno (il gain vale 1
     finche' non arriva il primo evento): click di un campione, anche a -24 dB. Ora il gain nasce a 0.
  3. fermare una pietra mentre la nota stava entrando la azzerava di colpo (`cancelScheduledValues` toglieva la
     rampa). Ora ogni nota ha una seconda uscita (`rel`) che sfuma da dove si trova (`fade`); la fine di ogni nota
     arriva a zero prima dello stop.
  Spostamento: arrivando su una nota nuova quello che suonava lascia il posto in circa un secondo (`renote`),
  prima restava sotto per venti secondi. Pietra bassa: livello da 1,7 a 0,95 (circa -5 dB), note piu' corte e piu'
  rade (6,5 s ogni 23,3 s, prima 9 ogni 19,3), attacco al tocco 0,9 s. Tolta una chiamata a una funzione che non
  esisteva (`sing`): una pietra toccata prima che arrivasse il suo campione restava muta fino al giro dopo.
  Misure prima / dopo (click trovati): spostamento 99 / 0, stop 13 / 0, cinque pietre lasciate suonare 14 / 0,
  puntatore che gira 0 dopo, tutto insieme 90 s: solo attacchi dei tuning fork. Non ascoltato; i glitch da
  carico del computer o del telefono non si vedono in questa prova.
- 13.12.2026 sera, "sento ancora click e plop, non e' fluido": misurato sul Mac di Francesco (riquadro browser
  dell'app, in silenzio). Nel suono del giardino nessun salto (solo attacchi dei tuning fork). Invece l'uscita
  audio del Mac girava a 24 kHz e si fermava a tratti (0,5 s ogni 40-50 s), allo stesso modo con un suono di
  prova qualsiasi; poco dopo era tornata a 48 kHz: e' il comportamento di cuffie bluetooth col microfono acceso
  (modalita' chiamata). Nel giardino: `latencyHint: 'playback'` (piu' margine, 21 ms invece di 5) e, se l'uscita
  parte sotto 44,1 kHz, il motore gira comunque a 48 kHz.
