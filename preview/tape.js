// PURPUR — Startseite "Tape"
// Ladesequenz, Neigung zur Maus / zum Handy, Decode-Text, Sticker-Cursor,
// Navigation nach dem Hero, Slideshow mit Glitch, Hintergrundvideos.
// Kein Framework, keine externen Skripte.

(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hoverFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v) { return Math.max(-1, Math.min(1, v)); };
  var pick = function (a) { return a[(Math.random() * a.length) | 0]; };

  // ---------------------------------------------------------------------------
  // Ladesequenz: Symbol dreht sich einmal, glitcht zum vollen Logo, Vorhang faellt
  // ---------------------------------------------------------------------------
  var loader = document.getElementById("loader");
  var loaded = false;
  var onLoaded = [];
  function whenLoaded(fn) { if (loaded) fn(); else onLoaded.push(fn); }
  function finishLoader() {
    loaded = true;
    if (loader) {
      loader.classList.add("is-out");
      setTimeout(function () { loader.remove(); }, 600);
    }
    document.documentElement.classList.remove("is-loading");
    onLoaded.forEach(function (fn) { fn(); });
  }
  // Kommt tape.js erst spaet an, hat die CSS-Notbremse in tape.css den Vorhang
  // schon ausgeblendet: dann nicht noch einmal das Scrollen sperren.
  var spaet = window.performance && performance.now() > 4500;
  if (loader && !reduce && !spaet) {
    document.documentElement.classList.add("is-loading");
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var pageLoaded = new Promise(function (r) {
      if (document.readyState === "complete") r(); else window.addEventListener("load", r, { once: true });
    });
    var choreo = new Promise(function (r) {
      setTimeout(function () { loader.classList.add("is-glitching"); setTimeout(r, 320); }, 480);
    });
    // Notbremse ab Seitenaufruf gerechnet, nicht ab Ausfuehrung von tape.js
    var fallback = new Promise(function (r) { setTimeout(r, Math.max(0, 4000 - performance.now())); });
    Promise.race([Promise.all([fontsReady, pageLoaded, choreo]), fallback]).then(finishLoader);
  } else {
    if (loader) loader.remove();
    loaded = true;
  }

  // ---------------------------------------------------------------------------
  // Laufbaender: Inhalt so oft wiederholen, dass ein Satz breiter als das Band
  // ist, dann den Satz verdoppeln und die Spur um die Haelfte verschieben --
  // so laeuft das Band nahtlos und fuellt auch breite Bildschirme.
  // ---------------------------------------------------------------------------
  function ticker(band) {
    if (band.hasAttribute("data-laeuft")) return;
    var satz = document.createElement("div");
    satz.className = "ticker__satz";
    while (band.firstChild) satz.appendChild(band.firstChild);
    var spur = document.createElement("div");
    spur.className = "ticker__spur";
    // Ein Flex-Band (Datumsband) behaelt Abstand und Ausrichtung seiner
    // Kinder; im Textband (Begriffe) bleiben die Leerzeichen dazwischen.
    var cs = getComputedStyle(band);
    if (cs.display.indexOf("flex") > -1) {
      var luecke = cs.columnGap && cs.columnGap !== "normal" ? cs.columnGap : "0px";
      satz.style.display = "flex";
      satz.style.gap = luecke;
      satz.style.paddingRight = luecke;
    } else {
      satz.style.display = "block";
      satz.style.paddingRight = "0.3em";
    }
    spur.appendChild(satz);
    band.appendChild(spur);
    band.setAttribute("data-laeuft", "");
    var vorlage = Array.prototype.slice.call(satz.childNodes);
    var bandBreite = band.getBoundingClientRect().width || window.innerWidth;
    var runden = 0;
    while (satz.getBoundingClientRect().width < bandBreite * 1.1 && runden < 12) {
      satz.appendChild(document.createTextNode(" "));
      vorlage.forEach(function (n) { satz.appendChild(n.cloneNode(true)); });
      runden++;
    }
    var kopie = satz.cloneNode(true);
    kopie.setAttribute("aria-hidden", "true");
    spur.appendChild(kopie);
    // gleichmaessiges Tempo: ca. 60 px pro Sekunde, egal wie lang der Satz ist
    var breite = satz.getBoundingClientRect().width;
    spur.style.setProperty("--ticker-dauer", Math.max(12, breite / 60).toFixed(1) + "s");
  }
  function alleTicker() { document.querySelectorAll("[data-ticker]").forEach(ticker); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(alleTicker); else alleTicker();

  // ---------------------------------------------------------------------------
  // Dresscode-Scanner: Filter, Antippen, Scan-Linie, Sprung von den Pillen
  // ---------------------------------------------------------------------------
  var scanner = document.getElementById("dc-scanner");
  if (scanner) {
    var kacheln = Array.prototype.slice.call(scanner.querySelectorAll(".dcs__kachel"));
    var filterKnoepfe = Array.prototype.slice.call(scanner.querySelectorAll(".dcs__filter"));
    var setzeFilter = function (f) {
      filterKnoepfe.forEach(function (k) { k.setAttribute("aria-pressed", String(k.getAttribute("data-filter") === f)); });
      scanner.classList.toggle("hat-filter", !!f);
      kacheln.forEach(function (k) {
        k.classList.toggle("is-treffer", !!f && (" " + k.getAttribute("data-kat") + " ").indexOf(" " + f + " ") > -1);
      });
    };
    filterKnoepfe.forEach(function (k) {
      k.addEventListener("click", function () {
        var f = k.getAttribute("data-filter");
        setzeFilter(k.getAttribute("aria-pressed") === "true" ? null : f);
      });
    });
    // Antippen (vor allem Handy): eine Kachel offen, erneutes Tippen schliesst
    kacheln.forEach(function (k) {
      k.addEventListener("click", function () {
        var war = k.classList.contains("is-offen");
        kacheln.forEach(function (x) { x.classList.remove("is-offen"); });
        if (!war) k.classList.add("is-offen");
      });
    });
    // Einmaliger Scan beim ersten Hinscrollen
    if ("IntersectionObserver" in window) {
      var scanIO = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          scanIO.disconnect();
          whenLoaded(function () { scanner.classList.add("is-scan"); });
        });
      }, { threshold: 0.35 });
      scanIO.observe(scanner.querySelector(".dcs__raster"));
    }
    // Pillen bei "who we are" springen mit passendem Filter zum Dresscode
    var pillenZiel = { gearheads: "gear", furballs: "fur", hounds: "fur", puppy: "fur", queens: "drag", drags: "drag", "self-made": "selfmade" };
    document.querySelectorAll("#who span").forEach(function (sp) {
      var f = pillenZiel[(sp.textContent || "").trim().toLowerCase()];
      if (!f) return;
      sp.setAttribute("data-dc-ziel", f);
      sp.setAttribute("role", "link");
      sp.setAttribute("tabindex", "0");
      sp.setAttribute("title", "See the look in our dresscode");
      var los = function () {
        setzeFilter(f);
        document.getElementById("dresscode").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
      };
      sp.addEventListener("click", los);
      sp.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); los(); } });
    });
  }

  // ---------------------------------------------------------------------------
  // Navigation erscheint erst, wenn der Hero durchgescrollt ist
  // ---------------------------------------------------------------------------
  var nav = document.getElementById("nav");
  var hero = document.querySelector("[data-hero]");
  if (nav && hero) {
    var navCheck = function () {
      nav.classList.toggle("is-visible", hero.getBoundingClientRect().bottom < 72);
    };
    window.addEventListener("scroll", navCheck, { passive: true });
    window.addEventListener("resize", navCheck);
    navCheck();
  }

  // ---------------------------------------------------------------------------
  // Hintergrundvideos: stumm, Schleife, nur abspielen, wenn sichtbar
  // ---------------------------------------------------------------------------
  var videos = document.querySelectorAll("video[data-bg]");
  videos.forEach(function (v) {
    v.muted = true; v.loop = true; v.playsInline = true;
    var rate = parseFloat(v.getAttribute("data-rate") || "1");
    v.playbackRate = rate; v.defaultPlaybackRate = rate;
  });
  if ("IntersectionObserver" in window) {
    var vo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.1 });
    videos.forEach(function (v) { vo.observe(v); });
  }

  // ---------------------------------------------------------------------------
  // Slideshow im Hero mit Glitch-Uebergang (chromatische Aberration)
  // ---------------------------------------------------------------------------
  var slides = document.getElementById("slides");
  if (slides) {
    var imgs = slides.querySelectorAll(".slide");
    var current = 0;
    setInterval(function () {
      if (document.hidden || imgs.length < 2) return;
      var next = (current + 1) % imgs.length;
      var swap = function () {
        imgs[current].classList.remove("is-active");
        imgs[next].classList.add("is-active");
        current = next;
      };
      if (reduce) { swap(); return; }
      slides.classList.add("pp-ca");
      setTimeout(swap, 130);
      setTimeout(function () { slides.classList.remove("pp-ca"); }, 340);
    }, 4200);
  }

  // ---------------------------------------------------------------------------
  // "+ you": eigenes Schlagwort eintippen, Enter legt es als Kachel an.
  // Nichts wird gespeichert oder verschickt -- beim Neuladen ist alles weg.
  // ---------------------------------------------------------------------------
  var feld = document.querySelector("[data-yourtag]");
  if (feld) {
    var STILE = [
      "font-family: var(--font-titel); font-size: 32px; padding: 10px 24px; background: #00ff9d; color: #0a0a0a; border-radius: 999px; transform: rotate(-2deg)",
      "font-weight: 900; font-style: oblique 12deg; font-size: 28px; text-transform: uppercase; padding: 10px 22px; background: #e2ff00; color: #0a0a0a; border-radius: 999px; transform: rotate(2deg)",
      "font-family: var(--font-titel); font-size: 32px; padding: 10px 24px; background: #0a0a0a; color: #ffffff; border-radius: 999px; transform: rotate(-3deg)",
      "font-weight: 100; font-size: 28px; text-transform: uppercase; padding: 10px 22px; border: 2px solid #00ff9d; color: #00ff9d; border-radius: 999px",
      "font-family: var(--font-titel); font-size: 32px; padding: 10px 24px; background: var(--hot); color: #0a0a0a; border-radius: 999px; transform: rotate(2deg)",
      "font-weight: 600; font-size: 26px; letter-spacing: 0.08em; text-transform: uppercase; padding: 12px 22px; background: #f3ece4; color: #5b12ff; border-radius: 6px",
      "font-weight: 100; font-style: oblique 12deg; font-size: 30px; text-transform: lowercase; padding: 10px 22px; border: 2px solid #ffffff; color: #ffffff; border-radius: 999px",
      "font-family: var(--font-titel); font-size: 32px; padding: 10px 24px; background: #e2ff00; color: #0a0a0a; border-radius: 999px; transform: rotate(3deg)",
      "font-weight: 900; font-size: 28px; text-transform: uppercase; padding: 10px 22px; background: #0a0a0a; color: #e2ff00; border-radius: 999px",
      "font-weight: 300; font-size: 28px; text-transform: uppercase; padding: 10px 22px; background: #f3ece4; color: #5b12ff; border-radius: 999px"
    ];
    var stilNr = 0;
    // -------------------------------------------------------------------------
    // Sperrliste. Haelt den Normalfall ab: jemand tippt etwas Menschenfeindliches
    // und fotografiert die Seite. Wer die Entwicklerkonsole aufmacht, umgeht das
    // in zehn Sekunden -- dagegen hilft nur, dass nichts gespeichert wird und
    // die Eingabe beim Neuladen weg ist.
    //
    // Bewusst NICHT gesperrt: die zurueckeroberten Begriffe der Szene (fag,
    // slut, whore, pup, pig, bitch, kink-Begriffe wie ageplay, cnc, ddlg).
    // Die stehen zum Teil selbst als Kachel auf der Seite.
    // -------------------------------------------------------------------------

    // Nur als ganzes Wort bzw. ganze Eingabe -- zu kurz oder zu mehrdeutig
    // fuer eine Teilstring-Suche.
    var SPERRE_WORT = (
      // Nationalsozialismus, Codes, Organisationen
      "nazi nazis neonazi naziboy hitler adolfhitler adolf heil heilhitler siegheil sieghail " +
      "hakenkreuz swastika drittesreich drittereich thirdreich reich nsdap ns ss gestapo " +
      "wehrmacht waffenss fuhrer fuehrer endlosung endloesung finalsolution holohoax " +
      "auschwitz gaskammer gaschamber zyklonb judenfrei judenrein arier aryan aryanpride " +
      "whitepower whitepride whitelivesmatter wlm 88 1488 14words 1888 168 combat18 c18 " +
      "blutundehre bloodandhonour blutundboden hammerskins wehrsportgruppe rahowa " +
      "identitar identitare identitaer generationidentity defendeurope remigration " +
      "umvolkung volkstod grossdeutschland grossedeutschland deutschlanddendeutschen " +
      "auslanderraus auslaenderraus afd npd dieheimat dritterweg iiiprozent kkk kuklux " +
      "kukluxklan faschist faschismus fascist fascism mussolini franco pinochet " +
      "hitlerjugend reichsburger reichsbuerger " +
      // Antisemitismus
      "judensau judenschwein kike yid heeb shylock zog judenfrage jewishquestion " +
      "greatreplacement grosseraustausch happymerchant khazar 6gorillion " +
      // Rassismus
      "nigger nigga negro neger coon jigaboo porchmonkey spearchucker darkie darky " +
      "golliwog zigeuner gyppo chink ching gook slanteye zipperhead chinavirus kungflu " +
      "jap towelhead raghead mudslime kanake kanacke kummelturke kuemmelturke " +
      "spic wetback beaner redskin injun squaw polack wop dago " +
      // Transfeindlichkeit
      "tranny trannie shemale heshe ladyboy trap attackhelicopter troon troons " +
      "biologicalmale realwomen adamandeve superstraight transtrender autogynephile " +
      // Schwulen- und Lesbenfeindlichkeit (nicht die zurueckeroberten Begriffe)
      "godhatesfags adamandsteve gaydisease aidsspreader conversiontherapy " +
      // Behindertenfeindlichkeit
      "retard retarded tard mongo mongoloid spast spasti spastic kruppel krueppel " +
      "downie sped " +
      // Sexualisierte Gewalt, Kinder, Tiere -- bei einer Fetischparty besonders heikel
      "pedo pedophile paedo pado paedophile pedobear loli lolicon shota shotacon " +
      "jailbait childporn kinderporno kinderporn nomap bestiality zoophile zoophilia " +
      "rape rapist prorape " +
      // Frauenfeindlichkeit, Incel
      "incel roastie femoid foid mgtow hitthewall " +
      // Menschenfeindlichkeit beim Namen genannt -- als Selbstbeschreibung
      // auf dieser Seite immer feindlich gemeint
      "racist racists racism rassist rassisten rassismus rassistisch " +
      "sexist sexists sexism sexismus sexistisch " +
      "homophob homophobe homophobic homophobia homophobie " +
      "transphob transphobe transphobic transphobia transphobie " +
      "biphob biphobe biphobia queerphob queerphobe queerphobia " +
      "enbyphobe aphobe aphobia " +
      "xenophob xenophobe xenophobia fremdenfeindlich " +
      "islamophob islamophobe islamophobia " +
      "antisemit antisemite antisemitic antisemitism antisemitismus " +
      "misogyn misogynist misogyny misogynie frauenfeind frauenfeindlich " +
      "ableist ableism behindertenfeindlich " +
      "bigot bigots bigotry hatespeech hategroup " +
      "terf terfs swerf gendercritical genderkritisch " +
      "proudboys proudboy qanon querdenker reichsflagge lugenpresse luegenpresse " +
      "volksverrater volksverraeter maga alllivesmatter bluelivesmatter " +
      // Koepfe der AfD und der Neuen Rechten. Mehrdeutige Nachnamen (Baum,
      // Storch, Spaniel, Gottschalk, Curio, Sichert, Holm) stehen nur als
      // vollstaendiger Name drin, sonst wuerde die Liste harmlose Woerter
      // treffen -- die zusammengezogene Schreibweise reicht, weil die ganze
      // Eingabe ohnehin ohne Leerzeichen geprueft wird.
      "weidel aliceweidel chrupalla tinochrupalla hocke hoecke bjornhocke bjoernhoecke " +
      "gauland alexandergauland vonstorch beatrixvonstorch krah maximilliankrah " +
      "maximilankrah maxkrah bystron petrbystron brandner stephanbrandner " +
      "boehringer peterboehringer reneaust renaust gottfriedcurio christinabaum " +
      "meuthen jorgmeuthen joergmeuthen fraukepetry petry kalbitz andreaskalbitz " +
      "tillschneider munzenmaier muenzenmaier berndbaumann leiferikholm " +
      "martinreichardt juergenpohl jurgenpohl helferich matthiashelferich " +
      "halemba danielhalemba gnauck hannesgnauck beckamp rogerbeckamp " +
      "frohnmaier markusfrohnmaier kotre kotrè steffenkotre kaygottschalk " +
      "dirkspaniel kleinwachter kleinwaechter nicolehochst nicolehoechst " +
      "janwenzelschmidt martinsichert ulrichsiegmund hanschristophberndt " +
      "dennishohloch sellner martinsellner kubitschek gotzkubitschek goetzkubitschek " +
      "juergenelsaesser jurgenelsasser erikahrens hohmann"
    ).split(" ");

    // Ueberall in der Eingabe -- nur eindeutige Wortstaemme, bei denen ein
    // Fehlalarm praktisch ausgeschlossen ist.
    var SPERRE_UEBERALL = (
      "hitler hakenkreuz swastika siegheil sieghail heilhitler judensau judenschwein " +
      "kike nigger nigga kanake kanacke chink gook towelhead raghead wetback beaner " +
      "zigeuner tranny trannie shemale retard mongoloid spast kruppel krueppel " +
      "pedophil paedophil pedobear lolicon shotacon jailbait childporn kinderporn " +
      "zyklon gaskammer gaschamber holohoax whitepower whitepride kukluxklan 1488 " +
      "combat18 blutundehre bloodandhonour judenfrei judenrein endlosung endloesung " +
      "finalsolution greatreplacement grosseraustausch deathto gasthe killall hangthe"
    ).split(" ");

    // Drei Lesarten jeder Eingabe, damit "N1GG4", "n i g g e r" und "niiigger"
    // nicht durchrutschen.
    var LEET = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t",
                 "8": "b", "@": "a", "$": "s", "!": "i", "|": "i", "+": "t" };
    function kompakt(s) {
      return String(s).toLowerCase().normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/ß/g, "ss")
        .replace(/[^a-z0-9]/g, "");
    }
    function leet(s) {
      return kompakt(String(s).toLowerCase().replace(/[@$!|+]/g, function (c) { return LEET[c]; }))
        .replace(/[013457]/g, function (c) { return LEET[c]; });
    }
    function gestaucht(s) { return s.replace(/(.)\1+/g, "$1"); }
    // Die gestauchte Lesart faengt "niiiigger" ab, verkuerzt aber auch
    // "coon" zu "con" und "ss" zu "s". Deshalb zaehlt sie erst ab fuenf
    // Zeichen -- kurz genug, um harmlose Woerter nicht mitzunehmen.
    function lesarten(s) {
      var k = kompakt(s), l = leet(s), out = [k, l];
      [gestaucht(k), gestaucht(l)].forEach(function (g) { if (g.length >= 5) out.push(g); });
      return out;
    }

    // Woerter, die das Stauchen faelschlich treffen wuerde (nigger -> niger).
    var ERLAUBT = {};
    "niger nigeria nigerian nigerien".split(" ").forEach(function (w) { ERLAUBT[w] = 1; });

    var WORT_SET = {};
    SPERRE_WORT.forEach(function (w) {
      if (!w) return;
      lesarten(w).forEach(function (f) { if (f) WORT_SET[f] = 1; });
    });
    var UEBERALL = [];
    SPERRE_UEBERALL.forEach(function (w) {
      if (!w) return;
      lesarten(w).forEach(function (f) { if (f && UEBERALL.indexOf(f) < 0) UEBERALL.push(f); });
    });

    // Vorsilben, nach denen ein gesperrtes Wort das Gegenteil meint.
    var NEGATION = { anti: 1, no: 1, non: 1, kein: 1, keine: 1, gegen: 1, against: 1,
                     fuck: 1, smash: 1, stop: 1, ex: 1, against_: 1 };

    function gesperrt(text) {
      // Der Bindestrich trennt bewusst nicht: "anti-racist" bleibt ein Wort,
      // und "n-i-g-g-e-r" wird ueber die kompakte Lesart trotzdem erwischt.
      var woerter = String(text).split(/[\s/,._+&]+/);
      var teile = [text];
      for (var w = 0; w < woerter.length; w++) {
        if (w > 0 && NEGATION[kompakt(woerter[w - 1])]) continue;
        teile.push(woerter[w]);
      }
      for (var i = 0; i < teile.length; i++) {
        if (ERLAUBT[kompakt(teile[i])]) continue;
        var formen = lesarten(teile[i]);
        for (var j = 0; j < formen.length; j++) {
          var f = formen[j];
          if (!f) continue;
          if (WORT_SET[f]) return true;
          for (var k = 0; k < UEBERALL.length; k++) {
            if (UEBERALL[k].length >= 4 && f.indexOf(UEBERALL[k]) >= 0) return true;
          }
        }
      }
      return false;
    }

    var eingabe = document.createElement("input");
    eingabe.type = "text";
    eingabe.className = "yourtag";
    eingabe.maxLength = 22;
    eingabe.placeholder = "+ you";
    eingabe.setAttribute("aria-label", "Add yourself to the list");
    eingabe.setAttribute("autocomplete", "off");
    eingabe.setAttribute("autocapitalize", "off");
    eingabe.setAttribute("spellcheck", "false");
    eingabe.setAttribute("enterkeyhint", "done");
    eingabe.style.cssText = feld.getAttribute("style");
    feld.parentNode.replaceChild(eingabe, feld);

    // Breite mitwachsen lassen: ein unsichtbarer Zwilling misst den Text.
    // Er uebernimmt die *berechneten* Schriftwerte des Feldes, damit die
    // Messung auch stimmt, wenn eine Medienabfrage die Schrift verkleinert.
    var lineal = document.createElement("span");
    lineal.setAttribute("aria-hidden", "true");
    lineal.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre";
    document.body.appendChild(lineal);
    function breiteAnpassen() {
      var cs = getComputedStyle(eingabe);
      lineal.style.font = cs.font || (cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily);
      lineal.style.fontStyle = cs.fontStyle;
      lineal.style.letterSpacing = cs.letterSpacing;
      lineal.style.textTransform = cs.textTransform;
      lineal.textContent = eingabe.value || eingabe.placeholder;
      var drumherum = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) +
                      parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth);
      eingabe.style.width = Math.ceil(lineal.getBoundingClientRect().width + drumherum + 2) + "px";
    }
    if (window.matchMedia) {
      var mq = window.matchMedia("(max-width: 760px)");
      (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(breiteAnpassen);
    }

    var nopeTimer = null;
    function abweisen() {
      eingabe.value = "";
      eingabe.classList.add("is-nope");
      eingabe.placeholder = "not here.";
      breiteAnpassen();
      clearTimeout(nopeTimer);
      nopeTimer = setTimeout(function () {
        eingabe.classList.remove("is-nope");
        eingabe.placeholder = "+ you";
        breiteAnpassen();
      }, 2200);
    }

    function anlegen() {
      var wort = eingabe.value.replace(/\s+/g, " ").trim();
      if (!wort) return;
      if (gesperrt(wort)) { abweisen(); return; }
      var tag = document.createElement("span");
      tag.className = "yourtag-neu";
      tag.style.cssText = STILE[stilNr % STILE.length];
      stilNr++;
      tag.textContent = wort;               // textContent, nie innerHTML
      eingabe.parentNode.insertBefore(tag, eingabe);
      eingabe.value = "";
      breiteAnpassen();
    }

    eingabe.addEventListener("input", breiteAnpassen);
    eingabe.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); anlegen(); }
    });
    eingabe.addEventListener("blur", anlegen);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(breiteAnpassen);
    breiteAnpassen();
  }

  if (reduce) return;

  // ---------------------------------------------------------------------------
  // Neigung: jede Gruppe kippt zur Maus (Desktop) bzw. mit dem Handy
  // ---------------------------------------------------------------------------
  var GROUPS = {
    hero: { max: 8, stufe: 0.45, tiefe: 1200, handy: 0.72, n: 2 },
    photo: { max: 7, stufe: 0.5, tiefe: 1100, handy: 1, n: 1 },
    who: { max: 10, stufe: 0.2, tiefe: 900, handy: 1, n: 2 },
    lineup: { max: 7, stufe: 0.06, tiefe: 1100, handy: 1, n: 5 },
    insight: { max: 7, stufe: 0.5, tiefe: 1100, handy: 1, n: 2 },
    flag: { max: 9, stufe: 0.3, tiefe: 900, handy: 1, n: 2 }
  };
  var groupEls = {};
  Object.keys(GROUPS).forEach(function (k) {
    var el = document.querySelector('[data-tilt="' + k + '"]');
    if (el) groupEls[k] = el;
  });
  // Empfindlichkeit der Neigung: Maus etwas kraeftiger als 1:1, Handy deutlich.
  var MAUS_FAKTOR = 1.35;
  var HANDY_FAKTOR = 2.2;
  var HANDY_GRAD = 18;   // so viel Grad Neigung entsprechen dem Vollausschlag
  function apply(k, x, y, boost) {
    var g = GROUPS[k], el = groupEls[k];
    if (!el) return;
    var m = g.max * (boost ? HANDY_FAKTOR * g.handy : MAUS_FAKTOR);
    for (var i = 0; i < g.n; i++) {
      var a = Math.max(0.2, 1 - i * g.stufe);
      el.style.setProperty("--t-" + k + "-l" + i,
        "perspective(" + g.tiefe + "px) rotateX(" + (-y * m * a).toFixed(2) + "deg) rotateY(" + (x * m * a).toFixed(2) + "deg)");
    }
  }
  var pending = false;
  var throttle = function (fn) {
    return function (arg) {
      if (pending) return; pending = true;
      requestAnimationFrame(function () { pending = false; fn(arg); });
    };
  };

  // Sticker-Cursor (nur mit feiner Maus)
  var cursor = document.getElementById("cursor");
  if (cursor && hoverFine) {
    document.documentElement.classList.add("has-cursor");
    var sel = 'a, button, input, textarea, select, label, [role="button"]';
    document.addEventListener("mouseover", function (e) { if (e.target.closest && e.target.closest(sel)) cursor.classList.add("is-hover"); });
    document.addEventListener("mouseout", function (e) { if (e.target.closest && e.target.closest(sel)) cursor.classList.remove("is-hover"); });
    document.addEventListener("mousedown", function () { cursor.classList.add("is-active"); });
    document.addEventListener("mouseup", function () { cursor.classList.remove("is-active"); });
    document.addEventListener("mouseleave", function () { cursor.classList.remove("is-shown"); });
  } else if (cursor) {
    cursor.remove(); cursor = null;
  }

  if (hoverFine) {
    window.addEventListener("mousemove", throttle(function (e) {
      if (cursor) {
        cursor.style.transform = "translate3d(" + e.clientX + "px," + e.clientY + "px,0) translate(-50%,-50%)";
        if (loaded) cursor.classList.add("is-shown");
      }
      Object.keys(groupEls).forEach(function (k) {
        var r = groupEls[k].getBoundingClientRect();
        if (!r.width || !r.height) return;
        apply(k, clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2)),
                 clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2)), false);
      });
    }), { passive: true });
    document.addEventListener("mouseleave", function () {
      Object.keys(groupEls).forEach(function (k) { apply(k, 0, 0, false); });
    });
  } else {
    // Handy: alle Gruppen folgen derselben Lage. Ohne Sensor bewegt das Scrollen.
    var all = function (x, y) { Object.keys(groupEls).forEach(function (k) { apply(k, x, y, true); }); };
    var sensor = false;
    window.addEventListener("scroll", throttle(function () {
      if (sensor) return;
      var t = window.scrollY / 260;
      all(clamp(Math.sin(t) * 0.62 + Math.sin(t * 1.618 + 1.3) * 0.38),
          clamp(Math.cos(t * 0.77 + 2.1) * 0.62 + Math.sin(t * 2.13) * 0.38));
    }), { passive: true });
    window.addEventListener("deviceorientation", throttle(function (e) {
      if (e.gamma == null || e.beta == null) return;
      sensor = true;
      all(clamp(e.gamma / HANDY_GRAD), clamp((e.beta - 45) / HANDY_GRAD));
    }));
    // iOS fragt den Lagesensor erst nach einer Beruehrung frei
    if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
      window.addEventListener("touchend", function () {
        DeviceOrientationEvent.requestPermission().catch(function () {});
      }, { once: true });
    }
  }

  // ---------------------------------------------------------------------------
  // Decode-Text: Zeichen wechseln zufaellig durch und zappeln durch die
  // Furion-Schnitte, bevor sie sich setzen. Vorbild ist das Announcement-Reel.
  // ---------------------------------------------------------------------------
  var CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!<>-_/[]{}=+*^?#";
  var WB = ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9", "w1 wi", "w3 wi", "w9 wi"];
  var TINT = ["", "", "", "ta", "tm", "tg"];
  function decode(el) {
    if (el._decoding) return;
    el._decoding = true;
    var original = el.innerHTML;
    var text = el.textContent;
    var chars = Array.from(text);
    var n = chars.length;
    var order = chars.map(function (_, i) { return i; });
    for (var i = n - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0; var t = order[i]; order[i] = order[j]; order[j] = t; }
    var S = 12, W = 10, revealAt = [];
    order.forEach(function (idx, pos) { revealAt[idx] = Math.floor((pos / n) * S); });
    // Nur innerhalb eines Wortes nowrap: sonst stuende die ganze Zeile
    // waehrend des Decodens in einer Zeile und ragte auf dem Handy raus.
    var wrap = document.createElement("span");
    var spans = [];
    var wort = null;
    chars.forEach(function (ch) {
      if (ch === " ") {
        wrap.appendChild(document.createTextNode(" "));
        wort = null;
        spans.push(null);
        return;
      }
      if (!wort) {
        wort = document.createElement("span");
        wort.style.whiteSpace = "nowrap";
        wrap.appendChild(wort);
      }
      var s = document.createElement("span");
      s.textContent = ch;
      wort.appendChild(s);
      spans.push(s);
    });
    el.textContent = "";
    el.appendChild(wrap);
    // Jedes Zeichen bekommt die Breite, die es am Ende hat. Sonst aendern die
    // zufaelligen Glyphen die Zeilenlaenge und der Text springt waehrend des
    // Decodens in eine andere Zeile.
    var breiten = spans.map(function (s) { return s ? s.getBoundingClientRect().width : 0; });
    for (var bi = 0; bi < spans.length; bi++) {
      if (!spans[bi]) continue;
      spans[bi].style.display = "inline-block";
      spans[bi].style.width = breiten[bi].toFixed(3) + "px";
      spans[bi].style.textAlign = "center";
    }
    var frame = 0;
    var timer = setInterval(function () {
      if (frame > S + W) {
        clearInterval(timer);
        el.innerHTML = original;
        el._decoding = false;
        return;
      }
      for (var k = 0; k < n; k++) {
        if (chars[k] === " ") continue;
        var settled = frame >= revealAt[k];
        spans[k].textContent = settled ? chars[k] : pick(CHARS);
        spans[k].className = frame < revealAt[k] + W ? "wb " + pick(WB) + " " + pick(TINT) : "";
      }
      frame++;
    }, 45);
  }
  // ---------------------------------------------------------------------------
  // Regel-Tapes rollen nacheinander auf, sobald sie in den Blick kommen.
  // ---------------------------------------------------------------------------
  var tapes = document.querySelectorAll("[data-tape]");
  if (tapes.length) {
    if ("IntersectionObserver" in window) {
      for (var ti = 0; ti < tapes.length; ti++) tapes[ti].className += " tape-roll";
      var letzte = 0;
      var tio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target;
          tio.unobserve(el);
          // Kommen mehrere gleichzeitig herein, laufen sie 110 ms versetzt an.
          var jetzt = (window.performance ? performance.now() : Date.now());
          var versatz = Math.max(0, letzte + 110 - jetzt);
          letzte = jetzt + versatz;
          setTimeout(function () { el.classList.add("is-on"); }, versatz);
        });
      }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
      for (var tj = 0; tj < tapes.length; tj++) tio.observe(tapes[tj]);
    }
  }

  // ---------------------------------------------------------------------------
  // Line-up: beim ersten Hinscrollen laeuft einmal eine Farbwelle durch die
  // Act-Kacheln -- jede wird nacheinander kurz bunt und wieder schwarz-weiss.
  // Die Verzoegerung steht pro Kachel in --welle-verzug; die Animation selbst
  // liegt im CSS. Bei reduzierter Bewegung kommt der Code gar nicht hierher.
  // ---------------------------------------------------------------------------
  var actKacheln = document.querySelectorAll(".act");
  var lineupRaster = document.querySelector('[data-tilt="lineup"]');
  if (actKacheln.length && lineupRaster && "IntersectionObserver" in window) {
    var welleIO = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      welleIO.disconnect();
      for (var wi = 0; wi < actKacheln.length; wi++) {
        actKacheln[wi].style.setProperty("--welle-verzug", (wi * 280) + "ms");
        actKacheln[wi].classList.add("is-welle");
      }
    }, { threshold: 0.3 });
    welleIO.observe(lineupRaster);
  }

  var targets = document.querySelectorAll("[data-decode]");
  if ("IntersectionObserver" in window && targets.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) whenLoaded(function () { decode(e.target); });
      });
    }, { threshold: 0.4 });
    targets.forEach(function (el) { io.observe(el); });
  }
})();
