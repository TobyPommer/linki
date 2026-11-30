/* =====================================================================
   PodFlow – Gesten- & Sprach-Engine (Mockup)
   ---------------------------------------------------------------------
   Bedienkonzept: keine Buttons, keine Taps. Alles über Bewegungen des
   rechten Daumens oder über Sprache.

   Gesten-Grammatik (siehe README):
     ARC    kurz halten (~0,25 s), dann gleiten -> Feature-Bogen / Moduswechsel
     DIAL   vertikal gleiten                    -> Fokus durch Liste drehen
     FLICK← schnell nach links                  -> öffnen / ausführen
     FLICK→ schnell nach rechts                 -> zurück
     TAP    Eintrag / Chip antippen             -> direkt auswählen
     CIRCLE Kreis zeichnen                      -> Posten
     HOLD   ~0,85 s still halten                -> Sprache (Push-to-Talk)
     (Bildschirmränder bleiben bewusst frei: iOS/Android-Systemgesten)
   ===================================================================== */
(() => {
  const C = window.PODFLOW_CONFIG;
  const $ = (s) => document.querySelector(s);
  const app = $("#app"), list = $("#list"), hero = $("#hero"), crumb = $("#crumb");
  const arcEl = $("#arc"), canvas = $("#trail"), ctx = canvas.getContext("2d");
  const voiceEl = $("#voice"), voiceText = $("#voiceText"), voiceInput = $("#voiceInput");
  const toastEl = $("#toast"), hintsEl = $("#hints");
  $("#brandName").textContent = C.brand.name;

  /* ---------------- Gesten-Parameter ---------------- */
  const G = {
    armMs: 260,        // kurz halten -> Bogen erscheint (dann gleiten)
    holdMs: 850,       // weiter still halten -> Sprache
    holdSlop: 10,      // erlaubte Bewegung beim Halten
    dialStart: 14,     // ab hier zählt vertikales Gleiten als Dial
    flickMin: 55,      // min. horizontale Strecke für Flick
    flickMaxMs: 420,   // max. Dauer für Flick
    arcDeadzone: 45,   // min. Abstand vom Anker für Bogen-Auswahl
    focusY: 0.60,      // Fokus-Linie (Daumenhöhe) relativ zur Höhe
  };
  const cssNum = (v) => parseFloat(getComputedStyle(app).getPropertyValue(v)) || 0;

  /* ---------------- Zustand ---------------- */
  const S = {
    mode: "consume",       // produce | consume
    level: "home",         // home | feature | detail | post
    feature: null, sub: null,
    focus: 0, memo: {},    // Fokus je Ebene merken
    prev: null,            // Rücksprung aus Posting
    rec: null, play: null, // laufende Aufnahme / Wiedergabe
    hand: "right", wake: false,
  };
  const feat = () => C.features.find((f) => f.id === S.feature);
  const subObj = () => feat()?.subs.find((s) => s.id === S.sub);

  function items() {
    if (S.level === "home") return C.features.map((f) => ({ id: f.id, label: f.label, icon: f.icon, color: f.color }));
    if (S.level === "feature") return feat().subs.map((s) => ({ ...s, icon: "•", color: feat().color }));
    if (S.level === "detail") return C.actions[S.mode].map((a) => ({ ...a, icon: a.id === "record" ? "●" : a.id === "play" ? "▶" : "✧", color: feat().color }));
    if (S.level === "post") return C.posting.targets.map((t) => ({ ...t, icon: "↗", color: "--accent" }));
    return [];
  }

  /* ---------------- Rendering ---------------- */
  function render() {
    const its = items();
    S.focus = Math.max(0, Math.min(its.length - 1, S.focus));
    const H = app.clientHeight, step = cssNum("--item-step"), fy = H * G.focusY;
    app.style.setProperty("--focus-y", fy + "px");

    // Liste
    list.innerHTML = "";
    its.forEach((it, i) => {
      const d = i - S.focus, li = document.createElement("li");
      li.className = "item" + (d === 0 ? " focus" : "");
      li.style.setProperty("--c", `var(${it.color})`);
      li.style.top = fy - step / 2 + "px";
      li.style.transform = `translateY(${d * step}px) scale(${d === 0 ? 1 : Math.max(0.7, 1 - Math.abs(d) * 0.1)})`;
      li.style.opacity = d === 0 ? 1 : Math.max(0, 1 - Math.abs(d) * 0.28);
      li.innerHTML = `<span>${it.label}</span><span class="ic">${it.icon}</span>`;
      list.appendChild(li);
    });

    // Rail-Position
    const rt = $("#railThumb");
    rt.style.top = (its.length > 1 ? (S.focus / (its.length - 1)) * 82 : 0) + "%";

    // Modus
    app.dataset.mode = S.mode;
    $("#modePill").textContent = S.mode === "produce" ? "● PRODUZIEREN" : "▶ KONSUMIEREN";

    // Farbe der Bühne folgt dem fokussierten Feature
    const f = S.level === "home" ? C.features[S.focus] : feat();
    const col = f ? `var(${f.color})` : "var(--accent)";
    app.style.setProperty("--hero-color", col);
    app.style.setProperty("--glow-color", f ? `color-mix(in srgb, ${col} 22%, transparent)` : "var(--accent-soft)");

    // Brotkrumen
    const parts = [C.brand.name];
    if (feat()) parts.push(feat().label);
    if (subObj()) parts.push(subObj().label);
    if (S.level === "post") parts.push("Posten");
    crumb.textContent = parts.join("  ›  ");

    renderHero(its[S.focus]);
  }

  function renderHero(cur) {
    const m = S.mode === "produce";
    if (S.level === "home") {
      const f = C.features[S.focus];
      hero.innerHTML = `
        <h1>${f.label}<span class="dot">.</span></h1>
        <p>${m ? "Produzieren unterwegs – erzähl deine Geschichte." : "Konsumieren unterwegs – " + C.brand.claim}</p>
        <div class="chips">${f.subs.map((s) => `<span class="chip" data-f="${f.id}" data-sub="${s.id}">${s.label}</span>`).join("")}</div>
        ${f.link ? `<p>Verbunden mit: ${f.link.map((id) => C.features.find((x) => x.id === id).label).join(" · ")}</p>` : ""}
        <div class="backend"></div>`;
    } else if (S.level === "feature") {
      hero.innerHTML = `
        <h1>${feat().label}<span class="dot">.</span></h1>
        <p>${cur.label} – ${m ? "aufnehmen, bearbeiten, posten." : "hören, sehen, zusammenfassen."}</p>
        <div class="chips">${feat().subs.map((s) => `<span class="chip ${s.id === cur.id ? "on" : ""}" data-f="${S.feature}" data-sub="${s.id}">${s.label}</span>`).join("")}</div>`;
    } else if (S.level === "detail") {
      hero.innerHTML = `
        <h1>${subObj().label}<span class="dot">.</span></h1>
        <p>${feat().label} · ${m ? "Produktion" : "Konsum"}</p>
        ${liveCard()}`;
    } else if (S.level === "post") {
      hero.innerHTML = `
        <h1>Posten<span class="dot">.</span></h1>
        <p>${S.prev?.label || "Inhalt"} → <b>${cur.label}</b></p>
        <p>← schnippen oder ◯ Kreis = veröffentlichen · → = abbrechen</p>`;
    }
    const b = hero.querySelector(".backend");
    if (b) b.remove();
    let be = app.querySelector(".backend");
    if (!be) { be = document.createElement("div"); be.className = "backend"; app.appendChild(be); }
    be.textContent = C.backend.join("  ·  ") + "  —  verbunden";
  }

  function liveCard() {
    if (S.rec) return `<div class="live"><div class="t"><span class="rec-dot"></span><span id="liveT">${fmt(S.rec.t)}</span></div>
      <div class="wave">${"<i></i>".repeat(28)}</div><p>Live-Transkription läuft (LLM) …</p></div>`;
    if (S.play) return `<div class="live"><div class="t">▶ <span id="liveT">${fmt(S.play.t)}</span> / ${fmt(S.play.len)}</div>
      <div class="bar"><i id="liveBar" style="width:${(S.play.t / S.play.len) * 100}%"></i></div></div>`;
    return `<div class="live"><div class="t" style="color:var(--fg-dim)">${S.mode === "produce" ? "Bereit zur Aufnahme" : "Bereit zum Abspielen"}</div>
      <p>${S.mode === "produce" ? "Halten = Sprache · ← = Aufnahme" : "← = Abspielen"}</p></div>`;
  }
  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  // Ticker für Aufnahme / Wiedergabe
  setInterval(() => {
    if (S.rec) {
      S.rec.t += 0.2;
      const t = $("#liveT"); if (t) t.textContent = fmt(S.rec.t);
      document.querySelectorAll(".wave i").forEach((i) => (i.style.height = 15 + Math.random() * 85 + "%"));
    }
    if (S.play) {
      S.play.t = Math.min(S.play.len, S.play.t + 0.2);
      const t = $("#liveT"), b = $("#liveBar");
      if (t) t.textContent = fmt(S.play.t);
      if (b) b.style.width = (S.play.t / S.play.len) * 100 + "%";
    }
  }, 200);

  /* ---------------- Navigation (Gesten & Sprache teilen diese API) ---------------- */
  /* Haptik: Android -> navigator.vibrate. iOS Safari kennt vibrate nicht;
     ab iOS 18 löst das Umschalten eines <input switch> einen Taptic-Impuls aus. */
  const hapLabel = (() => {
    const l = document.createElement("label"), i = document.createElement("input");
    i.type = "checkbox"; i.setAttribute("switch", ""); l.appendChild(i);
    l.style.cssText = "position:fixed;left:-9999px;opacity:0;pointer-events:none";
    document.body.appendChild(l); return l;
  })();
  const haptic = (p = 8) => {
    if (navigator.vibrate) navigator.vibrate(p);
    else try { hapLabel.click(); } catch (_) {}
  };
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
  }

  function move(delta) {
    const n = items().length, nf = Math.max(0, Math.min(n - 1, S.focus + delta));
    if (nf !== S.focus) { S.focus = nf; haptic(6); render(); }
  }
  function goFeature(id, subId) {
    S.memo[S.level] = S.focus;
    S.feature = id; S.rec = null; S.play = null;
    if (subId) { S.sub = subId; S.level = "detail"; S.focus = 0; }
    else { S.sub = null; S.level = "feature"; S.focus = 0; }
    haptic([10, 30, 10]); render();
  }
  function activate() {
    const cur = items()[S.focus];
    if (S.level === "home") return goFeature(cur.id);
    if (S.level === "feature") { S.sub = cur.id; S.level = "detail"; S.focus = 0; haptic([10, 30, 10]); return render(); }
    if (S.level === "detail") return runAction(cur.id);
    if (S.level === "post") return publish(cur);
  }
  function back() {
    haptic(12);
    if (S.level === "post") { restorePrev(); return toast("Posten abgebrochen"); }
    if (S.level === "detail") { S.level = "feature"; S.rec = S.play = null; S.focus = feat().subs.findIndex((s) => s.id === S.sub); S.sub = null; return render(); }
    if (S.level === "feature") { S.focus = C.features.findIndex((f) => f.id === S.feature); S.level = "home"; S.feature = null; return render(); }
    toast("Du bist am Start");
  }
  function home() { S.level = "home"; S.feature = S.sub = null; S.rec = S.play = null; S.focus = 0; render(); }

  function runAction(id) {
    switch (id) {
      case "record": S.rec = S.rec ? null : { t: 0 }; toast(S.rec ? "● Aufnahme läuft" : "Aufnahme gestoppt"); break;
      case "play":   S.play = S.play ? null : { t: 0, len: 180 }; toast(S.play ? "▶ Wiedergabe" : "Pausiert"); break;
      case "ai":      toast("✧ KI bearbeitet: Schnitt, Füllwörter, Pegel"); break;
      case "summary": toast("✧ Zusammenfassung erstellt"); break;
      case "draft":   toast("Entwurf gesichert"); break;
      case "save":    toast("Gemerkt für später"); break;
    }
    haptic(20); render();
  }

  function setMode(m) {
    if (S.mode === m) return;
    S.mode = m; S.rec = S.play = null;
    haptic([15, 40, 15]); toast(m === "produce" ? "● Modus: Produzieren" : "▶ Modus: Konsumieren"); render();
  }

  function openPost() {
    if (S.level === "post") return publish(items()[S.focus]);
    const label = subObj() ? `${feat().label} · ${subObj().label}` : feat() ? feat().label : "Story";
    S.prev = { level: S.level, feature: S.feature, sub: S.sub, focus: S.focus, label };
    S.level = "post"; S.focus = 0; haptic([10, 20, 10, 20, 10]); render();
  }
  function restorePrev() { Object.assign(S, { level: S.prev.level, feature: S.prev.feature, sub: S.prev.sub, focus: S.prev.focus }); S.prev = null; render(); }
  function publish(target) { const l = S.prev.label; restorePrev(); haptic([30, 50, 30]); toast(`↗ „${l}“ gepostet: ${target.label}`); }

  /* ---------------- Feature-Bogen ----------------
     Öffnet sich dort, wo der Daumen kurz hält (nicht am Bildschirmrand –
     der ist auf iPhone/Android für System-Gesten reserviert).
     6 Features im Bogen links vom Daumen + Modus-Knoten unten rechts. */
  const arc = { open: false, ax: 0, ay: 0, fx: 0, fy: 0, sel: -1, nodes: [] };
  const mirrorX = (x) => (S.hand === "left" ? app.clientWidth - x : x); // Eingabe & Ausgabe spiegeln

  function openArc(nx, ny) {
    const H = app.clientHeight, W = app.clientWidth;
    arc.ax = Math.min(nx, W - 95);
    const R = Math.min(cssNum("--arc-radius"), arc.ax - 40);
    arc.ay = Math.max(R + 100, Math.min(H - R - 40, ny));
    arc.fx = nx; arc.fy = ny;
    const n = C.features.length, a0 = 105, a1 = 255;
    arc.nodes = C.features.map((f, i) => ({ kind: "feature", f, ang: a0 + (i * (a1 - a0)) / (n - 1), r: R }));
    const other = S.mode === "produce" ? "consume" : "produce";
    arc.nodes.push({ kind: "mode", ang: 290, r: R * 0.72, to: other });
    arc.sel = -1; arc.open = true;
    arcEl.innerHTML = `<div class="anchor" style="left:${mirrorX(arc.ax)}px;top:${arc.ay}px"></div>` +
      arc.nodes.map((nd) => {
        const a = (nd.ang * Math.PI) / 180, x = arc.ax + nd.r * Math.cos(a), y = arc.ay - nd.r * Math.sin(a);
        if (nd.kind === "mode") {
          const c = nd.to === "produce" ? "--produce" : "--consume";
          return `<div class="node mode" style="--c:var(${c});left:${mirrorX(x)}px;top:${y}px">${nd.to === "produce" ? "●" : "▶"}<span>${nd.to === "produce" ? "Produzieren" : "Konsumieren"}</span></div>`;
        }
        return `<div class="node" style="--c:var(${nd.f.color});left:${mirrorX(x)}px;top:${y}px">${nd.f.icon}<span>${nd.f.label}</span></div>`;
      }).join("");
    arcEl.style.setProperty("--ax", mirrorX(arc.ax) + "px"); arcEl.style.setProperty("--ay", arc.ay + "px");
    arcEl.classList.add("open"); app.classList.add("arc-open"); haptic(10);
  }
  // Auswahl nach RICHTUNG der Daumenbewegung (Marking-Menu) – robust, auch blind bedienbar
  function updateArc(nx, ny) {
    const dx = nx - arc.fx, dy = ny - arc.fy;
    let sel = -1;
    if (Math.hypot(dx, dy) > G.arcDeadzone) {
      const ang = ((Math.atan2(-dy, dx) * 180) / Math.PI + 360) % 360;
      let best = 1e9;
      arc.nodes.forEach((nd, i) => { let d = Math.abs(nd.ang - ang); d = Math.min(d, 360 - d); if (d < best) { best = d; sel = i; } });
      if (best > 30) sel = -1;
    }
    if (sel !== arc.sel) {
      arc.sel = sel; if (sel >= 0) haptic(6);
      arcEl.querySelectorAll(".node").forEach((n, i) => n.classList.toggle("sel", i === sel));
    }
  }
  function closeArc(commit) {
    arcEl.classList.remove("open"); app.classList.remove("arc-open"); arc.open = false;
    if (!commit || arc.sel < 0) return;
    const nd = arc.nodes[arc.sel];
    if (nd.kind === "mode") setMode(nd.to); else goFeature(nd.f.id);
  }

  /* ---------------- Gesten-Erkennung ---------------- */
  let g = null, armTimer = null, holdTimer = null;
  const clearTimers = () => { clearTimeout(armTimer); clearTimeout(holdTimer); };

  function resizeCanvas() { canvas.width = app.clientWidth * devicePixelRatio; canvas.height = app.clientHeight * devicePixelRatio; }
  function pos(e) { const r = app.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  app.addEventListener("pointerdown", (e) => {
    if (voiceEl.classList.contains("open") && e.target === voiceInput) return;
    if (g) return; // nur ein Finger
    app.setPointerCapture(e.pointerId);
    const p = pos(e), nx = mirrorX(p.x);
    g = { id: e.pointerId, sx: nx, sy: p.y, t0: performance.now(), pts: [{ x: p.x, y: p.y }], type: "free", lastStep: p.y, moved: 0 };
    hintsEl.classList.add("hide");
    clearTimers();
    // Phase 1: kurz halten -> Bogen
    armTimer = setTimeout(() => {
      if (g && g.type === "free" && g.moved < G.holdSlop) { g.type = "arc"; openArc(g.sx, g.sy); }
    }, G.armMs);
    // Phase 2: weiter still halten -> Sprache
    holdTimer = setTimeout(() => {
      if (g && g.type === "arc" && g.moved < G.holdSlop) { closeArc(false); g.type = "voice"; startVoice(); }
    }, G.holdMs);
  });

  app.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.id) return;
    const p = pos(e), nx = mirrorX(p.x), dx = nx - g.sx, dy = p.y - g.sy;
    g.pts.push({ x: p.x, y: p.y }); g.moved = Math.max(g.moved, Math.hypot(dx, dy));
    drawTrail();
    if (g.type === "voice") return;
    if (g.type === "arc") { updateArc(nx, p.y); return; }
    if (g.type === "free" && Math.abs(dy) > G.dialStart && Math.abs(dy) > Math.abs(dx) * 1.2) g.type = "dial";
    if (g.type === "dial") {
      const step = cssNum("--item-step") * 0.7, d = p.y - g.lastStep;
      if (Math.abs(d) >= step) { move(d > 0 ? 1 : -1); g.lastStep = p.y; }
    }
  });

  const end = (e) => {
    if (!g || e.pointerId !== g.id) return;
    clearTimers();
    const p = pos(e), dx = mirrorX(p.x) - g.sx, dy = p.y - g.sy, dt = performance.now() - g.t0;
    const type = g.type, pts = g.pts;
    g = null; fadeTrail();

    if (type === "voice") return stopVoice();
    if (type === "arc") return closeArc(true);
    if (type === "free" && Math.hypot(dx, dy) < G.holdSlop && dt < G.armMs) return tap(mirrorX(p.x), p.y, p.x);
    if (isCircle(pts)) return openPost();
    if (type === "dial") return;
    if (Math.abs(dx) > G.flickMin && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < G.flickMaxMs * 2) return dx < 0 ? activate() : back();
  };
  app.addEventListener("pointerup", end);
  app.addEventListener("pointercancel", (e) => { if (!g || e.pointerId !== g.id) return; clearTimers(); if (g.type === "voice") stopVoice(); if (arc.open) closeArc(false); g = null; fadeTrail(); });

  /* Tippen = direkt auswählen (zusätzlich zu den Gesten) */
  function tap(nx, y, rawX) {
    // 1) Chips im Kopfbereich (Unterfunktionen) antippen
    for (const ch of hero.querySelectorAll(".chip[data-sub]")) {
      const r = ch.getBoundingClientRect(), a = app.getBoundingClientRect();
      if (rawX >= r.left - a.left && rawX <= r.right - a.left && y >= r.top - a.top && y <= r.bottom - a.top) {
        haptic(8); return goFeature(ch.dataset.f, ch.dataset.sub);
      }
    }
    // 2) Eintrag der Dreh-Liste antippen (rechte Bildschirmhälfte)
    if (nx < app.clientWidth * 0.35) return;
    const step = cssNum("--item-step"), fy = app.clientHeight * G.focusY;
    const i = S.focus + Math.round((y - fy) / step);
    const n = items().length;
    if (i < 0 || i >= n || Math.abs(i - S.focus) > 3) return;
    S.focus = i; activate();
  }

  function isCircle(pts) {
    if (pts.length < 14) return false;
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    let sum = 0, r = 0;
    for (let i = 1; i < pts.length; i++) {
      let a = Math.atan2(pts[i].y - cy, pts[i].x - cx) - Math.atan2(pts[i - 1].y - cy, pts[i - 1].x - cx);
      if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI;
      sum += a; r += Math.hypot(pts[i].x - cx, pts[i].y - cy);
    }
    return Math.abs(sum) > Math.PI * 1.6 && r / pts.length > 25;
  }

  function drawTrail() {
    if (!g) return;
    const d = devicePixelRatio, pts = g.pts;
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = 5;
    ctx.strokeStyle = getComputedStyle(app).getPropertyValue("--accent");
    ctx.globalAlpha = 0.7; ctx.beginPath();
    pts.slice(-40).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  function fadeTrail() { canvas.style.transition = "opacity .3s"; canvas.style.opacity = 0; setTimeout(() => { ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.transition = ""; canvas.style.opacity = 1; }, 300); }

  /* ---------------- Sprachsteuerung ---------------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, finalText = "", listening = false;

  function makeRec(continuous) {
    const r = new SR(); r.lang = "de-DE"; r.interimResults = true; r.continuous = continuous;
    r.onresult = (ev) => {
      let interim = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) {
          if (continuous) handleWake(t); else finalText += t;
        } else interim += t;
      }
      if (!continuous) voiceText.textContent = finalText + interim || "Ich höre zu …";
    };
    return r;
  }

  function startVoice() {
    haptic([20, 20, 20]);
    voiceEl.classList.add("open"); voiceText.textContent = "Ich höre zu …"; finalText = "";
    if (!SR) { voiceEl.classList.add("fallback"); voiceText.textContent = "Spracherkennung nicht verfügbar – Befehl tippen"; return; }
    stopWake();
    rec = makeRec(false);
    rec.onend = () => { listening = false; if (finalText.trim()) command(finalText); closeVoiceSoon(); startWake(); };
    rec.onerror = (e) => { voiceText.textContent = "Mikrofon: " + e.error; };
    try { rec.start(); listening = true; } catch (_) {}
  }
  function stopVoice() {
    if (!SR) { setTimeout(() => voiceInput.focus(), 50); return; }
    if (rec && listening) rec.stop(); else closeVoiceSoon();
  }
  function closeVoiceSoon() { setTimeout(() => { voiceEl.classList.remove("open", "fallback"); }, 650); }

  voiceInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const v = voiceInput.value; voiceInput.value = ""; voiceText.textContent = v; command(v); voiceInput.blur(); closeVoiceSoon(); }
    if (e.key === "Escape") { voiceInput.blur(); closeVoiceSoon(); }
    e.stopPropagation();
  });

  // Wachwort-Modus: dauerhaft zuhören, nur Befehle mit "Flow …" ausführen
  let wakeRec = null;
  function startWake() {
    if (!S.wake || !SR || wakeRec) return;
    wakeRec = makeRec(true);
    wakeRec.onend = () => { wakeRec = null; if (S.wake && !listening) setTimeout(startWake, 300); };
    try { wakeRec.start(); } catch (_) { wakeRec = null; }
  }
  function stopWake() { if (wakeRec) { const r = wakeRec; wakeRec = null; r.onend = null; r.stop(); } }
  function handleWake(t) {
    const n = norm(t);
    if (C.voiceCommands.wake.some((w) => has(n, w))) { voiceEl.classList.add("open"); voiceText.textContent = t; command(t); closeVoiceSoon(); }
  }

  const norm = (t) => " " + t.toLowerCase().replace(/[.,!?;:„“"]/g, " ").replace(/\s+/g, " ").trim() + " ";
  const has = (n, alias) => n.includes(" " + alias.toLowerCase() + " ");
  const any = (n, arr) => arr && arr.some((a) => has(n, a));

  /* Befehls-Interpreter: natürliche Sätze wie
     "Flow, öffne Studio Shorts", "zurück", "posten an Freunde", "Aufnahme starten" */
  function command(raw) {
    let n = norm(raw);
    C.voiceCommands.wake.forEach((w) => { n = n.replace(" " + w + " ", " "); });
    const V = C.voiceCommands;

    if (any(n, V.stop)) { S.rec = S.play = null; if (S.level === "post") restorePrev(); render(); return toast("Gestoppt"); }
    if (any(n, V.design)) return toggleDesign();
    if (any(n, V.help)) { hintsEl.classList.remove("hide"); return toast("Gesten eingeblendet"); }
    if (any(n, V.wakeOn)) return setWake(true);
    if (any(n, V.wakeOff)) return setWake(false);

    // Posting
    if (S.level === "post") {
      const t = C.posting.targets.find((t) => has(n, t.label));
      if (t) return publish(t);
    }
    if (any(n, C.posting.voice)) {
      openPost();
      const t = C.posting.targets.find((t) => has(n, t.label));
      if (t) publish(t);
      return;
    }
    if (any(n, V.back)) return back();
    if (any(n, V.home)) return home();
    if (any(n, V.produce)) return setMode("produce");
    if (any(n, V.consume)) return setMode("consume");

    // Aktionen auf Detail-Ebene
    if (S.level === "detail") {
      const a = C.actions[S.mode].find((a) => any(n, a.voice) || has(n, a.label));
      if (a) return runAction(a.id);
    }
    // Unterfunktion im aktuellen Feature
    if (feat()) {
      const s = feat().subs.find((s) => any(n, s.voice) || has(n, s.label));
      if (s && !C.features.some((f) => f.id !== S.feature && (any(n, f.voice) || has(n, f.label)))) return goFeature(S.feature, s.id);
    }
    // Feature (+ optional Unterfunktion im selben Satz)
    const f = C.features.find((f) => any(n, f.voice) || has(n, f.label));
    if (f) {
      const s = f.subs.find((s) => any(n, s.voice) || has(n, s.label));
      return goFeature(f.id, s && s.id);
    }
    // Unterfunktion global
    for (const f2 of C.features) {
      const s = f2.subs.find((s) => any(n, s.voice) || has(n, s.label));
      if (s) return goFeature(f2.id, s.id);
    }
    if (any(n, V.next)) return move(1);
    if (any(n, V.prev)) return move(-1);
    if (any(n, V.open)) return activate();
    toast(`Nicht verstanden: „${raw.trim()}“`);
  }

  function setWake(on) {
    S.wake = on; $("#wakeChk").checked = on;
    if (on) { startWake(); toast(SR ? "Wachwort „Flow“ aktiv" : "Spracherkennung nicht verfügbar"); }
    else { stopWake(); toast("Wachwort aus"); }
    saveDesign();
  }

  /* ---------------- Tastatur (nur Desktop-Test) ---------------- */
  document.addEventListener("keydown", (e) => {
    if (e.target.closest && e.target.closest(".design")) return;
    const k = e.key;
    if (k === "ArrowDown") move(1);
    else if (k === "ArrowUp") move(-1);
    else if (k === "ArrowLeft") S.hand === "left" ? back() : activate();
    else if (k === "ArrowRight") S.hand === "left" ? activate() : back();
    else if (k === "p") openPost();
    else if (k === "m") setMode(S.mode === "produce" ? "consume" : "produce");
    else if (k === "d") toggleDesign();
    else if (k === "v") { voiceEl.classList.add("open", "fallback"); voiceText.textContent = "Befehl eingeben"; setTimeout(() => voiceInput.focus(), 30); e.preventDefault(); }
    else if (k === "Escape") { voiceEl.classList.remove("open", "fallback"); }
  });

  /* ---------------- Design-Panel (visuelle Bearbeitung) ---------------- */
  const designEl = $("#design"), root = document.documentElement, KEY = "podflow-design";
  const defaults = {};
  function toggleDesign() { designEl.classList.toggle("open"); }
  function readVar(v) { return getComputedStyle(root).getPropertyValue(v).trim(); }
  function toHex(c) { const d = document.createElement("div"); d.style.color = c; document.body.appendChild(d); const m = getComputedStyle(d).color.match(/\d+/g); d.remove(); return m ? "#" + m.slice(0, 3).map((x) => (+x).toString(16).padStart(2, "0")).join("") : "#000000"; }

  designEl.querySelectorAll("[data-var]").forEach((inp) => {
    const v = inp.dataset.var, unit = inp.dataset.unit || "";
    defaults[v] = readVar(v);
    inp.value = inp.type === "color" ? toHex(defaults[v]) : parseFloat(defaults[v]);
    inp.addEventListener("input", () => { root.style.setProperty(v, inp.value + unit); saveDesign(); render(); if (arc.open) closeArc(false); });
  });
  $("#handSel").addEventListener("change", (e) => { S.hand = e.target.value; app.dataset.hand = S.hand; saveDesign(); render(); });
  $("#wakeChk").addEventListener("change", (e) => setWake(e.target.checked));
  $("#closeDesign").addEventListener("click", toggleDesign);
  $("#resetBtn").addEventListener("click", () => { localStorage.removeItem(KEY); location.reload(); });
  $("#exportBtn").addEventListener("click", () => {
    const out = $("#exportOut");
    out.value = ":root {\n" + Object.keys(defaults).map((v) => `  ${v}: ${readVar(v)};`).join("\n") + "\n}";
    out.classList.add("show"); out.select();
  });
  function saveDesign() {
    const vars = {}; Object.keys(defaults).forEach((v) => (vars[v] = root.style.getPropertyValue(v)));
    localStorage.setItem(KEY, JSON.stringify({ vars, hand: S.hand, wake: S.wake }));
  }
  function loadDesign() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (!d) return;
      Object.entries(d.vars || {}).forEach(([v, val]) => { if (val) { root.style.setProperty(v, val); const i = designEl.querySelector(`[data-var="${v}"]`); if (i) i.value = i.type === "color" ? toHex(val) : parseFloat(val); } });
      S.hand = d.hand || "right"; app.dataset.hand = S.hand; $("#handSel").value = S.hand;
      if (d.wake) { S.wake = true; $("#wakeChk").checked = true; }
    } catch (_) {}
  }

  /* ---------------- Start ---------------- */
  loadDesign();
  window.addEventListener("resize", () => { resizeCanvas(); render(); });
  resizeCanvas(); render(); startWake();
  // Debug-/Test-Zugriff
  window.PodFlow = { S, command, move, activate, back, openPost, setMode, render };
})();
