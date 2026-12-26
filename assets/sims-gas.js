/* Simulationen für Jahrgang 10 „Gasgesetze und Kreisprozesse“ (ideales Gas, ohne externe Bibliotheken) */
(function () {
  "use strict";

  const T0 = 273.15; // 0 °C in Kelvin

  // ---------- Hilfsfunktionen (wie in sims-kraft.js) ----------
  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function el(tag, attrs, html) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function de(x, d) { return x.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function frame(host, title, note) {
    host.classList.add("sim");
    host.innerHTML = "";
    const head = el("div", { class: "sim-head" }, `${title}<span>${note || "vereinfachte Simulation"}</span>`);
    const body = el("div", { class: "sim-body" });
    host.append(head, body);
    return body;
  }
  function surface(cv, aspect, draw) {
    cv.style.aspectRatio = String(aspect);
    let w = 0, h = 0;
    function redraw() {
      if (!w) return;
      const ctx = cv.getContext("2d");
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h);
    }
    function resize() {
      if (!cv.clientWidth || cv.clientWidth === w) return;
      w = cv.clientWidth; h = w / aspect;
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      redraw();
    }
    new ResizeObserver(resize).observe(cv);
    document.addEventListener("themechange", redraw);
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redraw);
    return { redraw };
  }
  function counter(label, id) { return `<div>${label}<b data-c="${id}">–</b></div>`; }
  function setCount(root, id, v) { const b = root.querySelector(`[data-c="${id}"]`); if (b) b.innerHTML = v; }

  // Gemeinsame Animationsschleife, nur für sichtbare Simulationen
  const animators = new Set();
  let last = 0;
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    animators.forEach((a) => { if (a.visible) a.step(dt); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  function animate(host, step) {
    const a = { visible: false, step };
    new IntersectionObserver((es) => { a.visible = es[0].isIntersecting; }).observe(host);
    animators.add(a);
  }

  // Teilchen in einem Einheitsquadrat, Geschwindigkeit ~ Wurzel aus T
  function gas(n, seed) {
    let s = seed || 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const p = [];
    for (let i = 0; i < n; i++) p.push({ x: rnd(), y: rnd(), a: rnd() * Math.PI * 2 });
    return {
      step(dt, speed) {
        p.forEach((q) => {
          q.x += Math.cos(q.a) * speed * dt; q.y += Math.sin(q.a) * speed * dt;
          if (q.x < 0) { q.x = -q.x; q.a = Math.PI - q.a; }
          if (q.x > 1) { q.x = 2 - q.x; q.a = Math.PI - q.a; }
          if (q.y < 0) { q.y = -q.y; q.a = -q.a; }
          if (q.y > 1) { q.y = 2 - q.y; q.a = -q.a; }
        });
      },
      draw(ctx, x, y, w, h, col, r) {
        const R = r || 3.2;
        ctx.fillStyle = col;
        p.forEach((q) => { ctx.beginPath(); ctx.arc(x + R + q.x * (w - 2 * R), y + R + q.y * (h - 2 * R), R, 0, Math.PI * 2); ctx.fill(); });
      },
    };
  }

  // Koordinatensystem mit Gitter. b = {x, y, w, h} (y oben), o = Bereiche, Teilung, Beschriftung
  function axes(ctx, b, o) {
    const X = (v) => b.x + (v - o.x0) / (o.x1 - o.x0) * b.w;
    const Y = (v) => b.y + b.h - (v - o.y0) / (o.y1 - o.y0) * b.h;
    const ticks = (a, z, d) => { const t = []; for (let v = Math.ceil(a / d - 1e-9) * d; v <= z + 1e-9; v += d) t.push(+v.toFixed(6)); return t; };
    const xt = ticks(o.x0, o.x1, o.dx), yt = ticks(o.y0, o.y1, o.dy);
    ctx.save();
    ctx.strokeStyle = css("--line"); ctx.lineWidth = 1;
    xt.forEach((v) => { ctx.beginPath(); ctx.moveTo(X(v), b.y); ctx.lineTo(X(v), b.y + b.h); ctx.stroke(); });
    yt.forEach((v) => { ctx.beginPath(); ctx.moveTo(b.x, Y(v)); ctx.lineTo(b.x + b.w, Y(v)); ctx.stroke(); });
    ctx.strokeStyle = css("--fg"); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(b.x, b.y - 4); ctx.lineTo(b.x, b.y + b.h); ctx.lineTo(b.x + b.w + 4, b.y + b.h); ctx.stroke();
    ctx.fillStyle = css("--muted"); ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    const xe = o.xEvery || 1, ye = o.yEvery || 1;
    xt.forEach((v, i) => { if (i % xe === 0) ctx.fillText(de(v, o.xd || 0), X(v), b.y + b.h + 4); });
    ctx.textAlign = "right"; ctx.fillText(o.xl, b.x + b.w + 4, b.y + b.h + 18);
    ctx.textBaseline = "middle";
    yt.forEach((v, i) => { if (i % ye === 0) ctx.fillText(de(v, o.yd || 0), b.x - 5, Y(v)); });
    ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillText(o.yl, b.x + 6, b.y - 2);
    ctx.restore();
    return { X, Y };
  }
  function cross(ctx, x, y, col) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x - 4, y + 4); ctx.lineTo(x + 4, y - 4); ctx.stroke();
    ctx.restore();
  }
  // Ausgleichsgerade y = m x + b (kleinste Quadrate)
  function fit(pts) {
    const n = pts.length;
    if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    pts.forEach(([x, y]) => { sx += x; sy += y; sxx += x * x; sxy += x * y; });
    const d = n * sxx - sx * sx;
    if (Math.abs(d) < 1e-9) return null;
    const m = (n * sxy - sx * sy) / d;
    return { m, b: (sy - m * sx) / n };
  }
  // Farbe des Wassers von kalt (blau) nach warm (rot)
  function waterColor(theta, alpha) {
    const t = Math.max(0, Math.min(1, theta / 80));
    const r = Math.round(70 + 170 * t), g = Math.round(140 - 60 * t), b = Math.round(230 - 170 * t);
    return `rgba(${r},${g},${b},${alpha})`;
  }
  // Rundes Zeigerinstrument
  function dial(ctx, cx, cy, r, val, max, step, label) {
    ctx.save();
    ctx.fillStyle = css("--bg"); ctx.strokeStyle = css("--fg"); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, ang = (v) => a0 + (a1 - a0) * Math.min(1.04, v / max);
    ctx.strokeStyle = css("--muted"); ctx.fillStyle = css("--muted"); ctx.lineWidth = 1; ctx.font = "9px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (let v = 0; v <= max + 1e-9; v += step) {
      const a = ang(v);
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); ctx.stroke();
      if (r > 30) ctx.fillText(String(v), cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6);
    }
    const a = ang(val);
    ctx.strokeStyle = css("--fgeg"); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85); ctx.stroke();
    ctx.fillStyle = css("--fg"); ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, Math.PI * 2); ctx.fill();
    if (label) { ctx.font = "11px system-ui, sans-serif"; ctx.fillStyle = css("--muted"); ctx.textAlign = "left"; ctx.fillText(label, cx + r + 5, cy - r * 0.6); }
    ctx.restore();
  }
  function arrowV(ctx, x, y1, y2, col, label, right) {
    const dir = Math.sign(y2 - y1) || 1, hd = Math.min(10, Math.abs(y2 - y1) * 0.6);
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.lineCap = "round";
    if (Math.abs(y2 - y1) > 2) { ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2 - dir * hd * 0.8); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x, y2); ctx.lineTo(x - 5, y2 - dir * Math.max(hd, 6)); ctx.lineTo(x + 5, y2 - dir * Math.max(hd, 6)); ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = "600 12px system-ui, sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = right ? "left" : "right";
      ctx.fillText(label, x + (right ? 9 : -9), (y1 + y2) / 2);
    }
    ctx.restore();
  }

  // =====================================================================
  // 1) Boyle-Mariotte-Gerät: Volumen einstellen, Druck ablesen
  // =====================================================================
  function boyle(host) {
    const K = 20; // p · V in N/cm² · Skt.
    const body = frame(host, "Boyle-Mariotte-Gerät", "Temperatur bleibt gleich · Skt. = Skalenteile");
    body.innerHTML = `
      <div class="ctrl">
        <label>Volumen <input type="range" min="0.8" max="4.5" step="0.1" value="2" data-v><output data-vo></output></label>
        <button class="btn" data-fast>schnell auf das halbe Volumen</button>
      </div>
      <canvas aria-label="Zylinder mit Kolben und Teilchen, Manometer und p-V-Diagramm"></canvas>
      <div class="ctrl">
        <button class="btn primary" data-take>Messwert übernehmen</button>
        <button class="btn" data-clear>Messwerte löschen</button>
        <label><input type="checkbox" data-curve> Kurve $p \\cdot V = \\text{konstant}$</label>
      </div>
      <div class="counts">${counter("Volumen V", "v")}${counter("Druck p", "p")}${counter("p · V", "pv")}${counter("Temperatur der Luft", "t")}</div>`;
    const q = (s) => body.querySelector(s);
    let V = 2, heat = 0; // heat: Erwärmung in K über 20 °C nach schnellem Zusammendrücken
    let pts = [];
    const g = gas(26, 11);
    const p = () => K / V * (293 + heat) / 293;
    const s = surface(q("canvas"), 1.75, (ctx, w, h) => {
      // links: Zylinder (Kolben links, Luft rechts), Manometer oben
      const cx0 = 14, cx1 = w * 0.47, cy = h * 0.42, ch = h * 0.22;
      const k = (cx1 - cx0 - 24) / 4.5, xp = cx1 - V * k; // Kolbenvorderkante
      ctx.fillStyle = waterColor(Math.min(80, heat * 3), 0.18);
      ctx.fillRect(xp, cy, cx1 - xp, ch);
      g.draw(ctx, xp + 2, cy + 2, cx1 - xp - 4, ch - 4, css("--accent-2"), 3);
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx0, cy); ctx.lineTo(cx1, cy); ctx.lineTo(cx1, cy + ch); ctx.lineTo(cx0, cy + ch); ctx.stroke();
      ctx.fillStyle = css("--muted"); ctx.globalAlpha = 0.5; ctx.fillRect(xp - 9, cy + 2, 9, ch - 4); ctx.globalAlpha = 1;
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 1.2; ctx.strokeRect(xp - 9, cy + 2, 9, ch - 4);
      ctx.fillStyle = css("--soft"); ctx.fillRect(cx0 - 10, cy + ch / 2 - 4, xp - 9 - cx0 + 10, 8); ctx.strokeRect(cx0 - 10, cy + ch / 2 - 4, xp - 9 - cx0 + 10, 8);
      // Skala unter dem Zylinder (0 an der rechten Wand)
      const sy = cy + ch + 8;
      ctx.strokeStyle = css("--muted"); ctx.fillStyle = css("--muted"); ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.lineWidth = 1;
      for (let v = 0; v <= 4.5 + 1e-9; v += 0.5) {
        const x = cx1 - v * k; ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x, sy + (v % 1 ? 4 : 7)); ctx.stroke();
        if (v % 1 === 0) ctx.fillText(String(v), x, sy + 9);
      }
      ctx.fillText("V in Skt.", (cx0 + cx1) / 2, sy + 22);
      ctx.strokeStyle = css("--fgeg"); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xp, cy - 4); ctx.lineTo(xp, sy + 7); ctx.stroke(); ctx.setLineDash([]);
      // Manometer
      const mx = cx1 - 20, my = cy - h * 0.16, mr = Math.min(h * 0.13, 42);
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx, cy); ctx.lineTo(mx, my + mr); ctx.stroke();
      dial(ctx, mx, my, mr, p(), 25, 5, "N/cm²");
      // rechts: p-V-Diagramm
      const { X, Y } = axes(ctx, { x: w * 0.58, y: 18, w: w * 0.39, h: h - 56 }, { x0: 0, x1: 4.5, y0: 0, y1: 25, dx: 0.5, dy: 5, xEvery: 2, xl: "V in Skt.", yl: "p in N/cm²" });
      if (q("[data-curve]").checked) {
        ctx.strokeStyle = css("--accent-2"); ctx.lineWidth = 2; ctx.beginPath();
        for (let v = 0.8; v <= 4.5; v += 0.02) { const yy = Y(K / v); v === 0.8 ? ctx.moveTo(X(v), yy) : ctx.lineTo(X(v), yy); }
        ctx.stroke();
      }
      pts.forEach(([v, pp]) => cross(ctx, X(v), Y(pp), css("--f1")));
      ctx.fillStyle = css("--fgeg"); ctx.beginPath(); ctx.arc(X(V), Y(Math.min(25, p())), 3.5, 0, Math.PI * 2); ctx.fill();
    });
    function show() {
      q("[data-vo]").textContent = de(V, 1) + " Skt.";
      setCount(body, "v", de(V, 1) + " Skt.");
      setCount(body, "p", de(p(), 1) + " N/cm²");
      setCount(body, "pv", de(p() * V, 1));
      setCount(body, "t", de(20 + heat, 1) + " °C");
    }
    q("[data-v]").addEventListener("input", () => { V = +q("[data-v]").value; show(); });
    q("[data-fast]").addEventListener("click", () => {
      const nv = Math.max(0.8, Math.round(V / 2 * 10) / 10);
      heat += 293 * (Math.pow(V / nv, 0.14) - 1); // kurz wärmer (vereinfacht)
      V = nv; q("[data-v]").value = V; show();
    });
    q("[data-take]").addEventListener("click", () => {
      pts = pts.filter(([v]) => Math.abs(v - V) > 1e-6);
      pts.push([V, Math.round(p() * 10) / 10]); show();
    });
    q("[data-clear]").addEventListener("click", () => { pts = []; show(); });
    q("[data-curve]").addEventListener("change", show);
    let tShow = 0;
    animate(host, (dt) => {
      heat *= Math.exp(-dt / 5); if (heat < 0.02) heat = 0;
      g.step(dt, 0.45 * Math.sqrt((293 + heat) / 293));
      tShow += dt; if (tShow > 0.15) { tShow = 0; show(); }
      s.redraw();
    });
    show();
    if (window.Phy) window.Phy.renderMath(body);
  }

  // =====================================================================
  // 2) Wasserbad: isochor (Bügelglas, Druck) oder isobar (Spritze, Volumen)
  // =====================================================================
  const MODES = {
    isochor: {
      title: "Bügelglas im Wasserbad", note: "Volumen bleibt gleich · Drucksensor und Thermometer",
      q: "p", unit: "kPa", qd: 1, k: 0.3555, th: [5, 80], start: 20,
      zoom: { x0: 0, x1: 80, y0: 95, y1: 130, dx: 5, dy: 5, xEvery: 2 }, full: { y1: 130, dy: 10 },
      probe: [[20.5, 103.8], [21, 104.1], [22.5, 105.6], [23.5, 106.1], [24.5, 106.6], [26, 107.0], [27, 107.5], [28, 108.0], [29, 108.3], [30, 108.8],
        [31.5, 109.2], [32, 109.4], [33, 109.8], [34, 110.2], [35, 110.5], [36.5, 110.7], [37, 111.1], [38, 111.3], [39, 111.7], [40, 111.9]],
      probeLabel: "Messung vom 03.11. laden",
      read: (v) => Math.round((v + (Math.random() - 0.5) * 0.3) * 10) / 10,
    },
    isobar: {
      title: "Glasspritze im Wasserbad", note: "Kolben frei beweglich · Druck bleibt gleich",
      q: "V", unit: "ml", qd: 1, k: 0.2661, th: [1, 65], start: 65,
      zoom: { x0: 0, x1: 70, y0: 70, y1: 95, dx: 5, dy: 5, xEvery: 2 }, full: { y1: 100, dy: 10 },
      probe: [[63.9, 89.5], [51.5, 86.5], [42.3, 84.0], [35.4, 82.0], [30.3, 80.5], [1.0, 73.0]],
      probeLabel: "Messung aus dem Unterricht laden",
      read: (v) => Math.round(v * 2) / 2,
    },
  };
  function wasserbad(host, opts) {
    const M = MODES[opts.mode] || MODES.isochor;
    const iso = M === MODES.isochor;
    const body = frame(host, M.title, M.note);
    body.innerHTML = `
      <div class="ctrl">
        <label>Wassertemperatur <input type="range" min="${M.th[0]}" max="${M.th[1]}" step="0.5" value="${M.start}" data-t><output data-to></output></label>
        <label>Diagramm <select data-view>
          <option value="zoom">Messbereich (°C)</option>
          <option value="celsius">bis −300 °C</option>
          <option value="kelvin">Temperatur in Kelvin</option>
        </select></label>
      </div>
      <canvas aria-label="${iso ? "Bügelglas mit Drucksensor im Wasserbad" : "Spritze im Wasserbad"} und Diagramm"></canvas>
      <div class="ctrl">
        <button class="btn primary" data-take>Messwert übernehmen</button>
        <button class="btn" data-clear>Messwerte löschen</button>
        <button class="btn" data-probe>${M.probeLabel}</button>
        <label><input type="checkbox" data-fit> Ausgleichsgerade</label>
      </div>
      <div class="counts">${counter("Temperatur ϑ", "th")}${counter("Temperatur T", "tk")}${counter(iso ? "Druck p" : "Volumen V", "q")}${counter(`${M.q} / ϑ`, "qc")}${counter(`${M.q} / T`, "qk")}${counter("Gerade: " + M.q + " = 0 bei", "zero")}</div>`;
    const q = (s) => body.querySelector(s);
    let th = M.start, pts = [];
    const g = gas(iso ? 22 : 16, iso ? 5 : 9);
    const val = () => M.k * (th + T0);
    const s = surface(q("canvas"), 1.75, (ctx, w, h) => {
      // links: Topf mit Wasser
      const bx = 12, bw = w * 0.4, by = h * 0.2, bh = h * 0.72;
      ctx.fillStyle = waterColor(th, 0.28); ctx.fillRect(bx, by + bh * 0.12, bw, bh * 0.88);
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by); ctx.stroke();
      ctx.fillStyle = css("--muted"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText("Wasser " + de(th, 1) + " °C", bx + 6, by + bh * 0.12 + 4);
      if (iso) {
        // Bügelglas mit Deckel, Sensor und Thermometer
        const gx = bx + bw * 0.22, gw = bw * 0.56, gy = by + bh * 0.2, gh = bh * 0.72;
        ctx.fillStyle = css("--bg"); ctx.fillRect(gx, gy, gw, gh);
        g.draw(ctx, gx + 3, gy + 3, gw - 6, gh - 6, css("--accent-2"), 3);
        ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(gx, gy, gw, gh, 6); ctx.stroke();
        ctx.fillStyle = css("--muted"); ctx.fillRect(gx - 4, gy - 8, gw + 8, 8);
        ctx.fillStyle = css("--fres"); ctx.fillRect(gx + 6, gy + gh - 26, 20, 20);
        ctx.fillStyle = css("--bg"); ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("p", gx + 16, gy + gh - 16);
        // Tablet-Anzeige
        const tx = bx + bw * 0.2, ty = 6;
        ctx.fillStyle = css("--soft"); ctx.strokeStyle = css("--fg"); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect(tx, ty, bw * 0.6, by - 14, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = css("--accent"); ctx.font = "600 15px system-ui, sans-serif";
        ctx.fillText(de(val(), 1) + " kPa", tx + bw * 0.3, ty + (by - 14) / 2);
      } else {
        // Spritze senkrecht, Luft unten, Kolben oben
        const sx = bx + bw * 0.36, sw = bw * 0.28, sb = by + bh - 8, smax = bh * 0.82;
        const hv = val() / 100 * smax; // 100 ml = ganze Länge
        ctx.fillStyle = css("--bg"); ctx.fillRect(sx, sb - hv, sw, hv);
        g.draw(ctx, sx + 2, sb - hv + 2, sw - 4, hv - 4, css("--accent-2"), 3);
        ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sx, sb - smax); ctx.lineTo(sx, sb); ctx.lineTo(sx + sw, sb); ctx.lineTo(sx + sw, sb - smax); ctx.stroke();
        ctx.fillStyle = css("--muted"); ctx.fillRect(sx + 1, sb - hv - 7, sw - 2, 7);
        ctx.fillRect(sx + sw / 2 - 3, by - 6, 6, sb - hv - 7 - by + 6);
        ctx.strokeStyle = css("--muted"); ctx.lineWidth = 1; ctx.font = "9px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = css("--muted");
        for (let v = 0; v <= 100; v += 10) { const y = sb - v / 100 * smax; ctx.beginPath(); ctx.moveTo(sx + sw, y); ctx.lineTo(sx + sw + (v % 20 ? 4 : 7), y); ctx.stroke(); if (v % 20 === 0) ctx.fillText(String(v), sx + sw + 9, y); }
      }
      // rechts: Diagramm
      const view = q("[data-view]").value;
      const lo = view === "zoom" ? M.zoom : view === "celsius"
        ? { x0: -300, x1: M.th[1] + 5, y0: 0, y1: M.full.y1, dx: 25, dy: M.full.dy, xEvery: 4 }
        : { x0: 0, x1: 375, y0: 0, y1: M.full.y1, dx: 25, dy: M.full.dy, xEvery: 4 };
      const kel = view === "kelvin";
      const { X, Y } = axes(ctx, { x: w * 0.56, y: 18, w: w * 0.41, h: h - 56 },
        Object.assign({ xl: kel ? "T in K" : "ϑ in °C", yl: `${M.q} in ${M.unit}` }, lo));
      const xs = (t) => kel ? t + T0 : t;
      const f = fit(pts.map(([t, v]) => [xs(t), v]));
      if (q("[data-fit]").checked && f) {
        const xa = Math.max(lo.x0, view === "zoom" ? lo.x0 : -f.b / f.m), xb = lo.x1;
        ctx.save();
        ctx.beginPath(); ctx.rect(X(lo.x0), Y(lo.y1), X(lo.x1) - X(lo.x0), Y(lo.y0) - Y(lo.y1)); ctx.clip();
        ctx.strokeStyle = css("--accent-2"); ctx.lineWidth = 2;
        const xm = Math.min(...pts.map(([t]) => xs(t)));
        ctx.beginPath(); ctx.moveTo(X(xm), Y(f.m * xm + f.b)); ctx.lineTo(X(xb), Y(f.m * xb + f.b)); ctx.stroke();
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(X(xa), Y(f.m * xa + f.b)); ctx.lineTo(X(xm), Y(f.m * xm + f.b)); ctx.stroke();
        ctx.restore();
        if (view !== "zoom") {
          const z = -f.b / f.m;
          if (z >= lo.x0 && z <= lo.x1) {
            ctx.strokeStyle = css("--fgeg"); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(z), Y(0), 5, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = css("--fgeg"); ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "bottom";
            ctx.fillText(de(z, 0) + (kel ? " K" : " °C"), X(z) + 9, Y(0) - 7);
          }
        }
      }
      pts.forEach(([t, v]) => cross(ctx, X(xs(t)), Y(v), css("--f1")));
    });
    function show() {
      q("[data-to]").textContent = de(th, 1) + " °C";
      setCount(body, "th", de(th, 1) + " °C");
      setCount(body, "tk", de(th + 273, 1) + " K");
      setCount(body, "q", de(val(), M.qd) + " " + M.unit);
      setCount(body, "qc", Math.abs(th) < 0.5 ? "–" : de(val() / th, 2) + " " + M.unit + "/°C");
      setCount(body, "qk", de(val() / (th + 273), 3) + " " + M.unit + "/K");
      const f = fit(pts);
      setCount(body, "zero", q("[data-fit]").checked && f ? de(-f.b / f.m, 0) + " °C" : "–");
      s.redraw();
    }
    q("[data-t]").addEventListener("input", () => { th = +q("[data-t]").value; show(); });
    q("[data-view]").addEventListener("change", show);
    q("[data-fit]").addEventListener("change", show);
    q("[data-take]").addEventListener("click", () => { pts = pts.filter(([t]) => t !== th); pts.push([th, M.read(val())]); show(); });
    q("[data-clear]").addEventListener("click", () => { pts = []; show(); });
    q("[data-probe]").addEventListener("click", () => { pts = M.probe.map((x) => x.slice()); show(); });
    if (opts.view) q("[data-view]").value = opts.view;
    animate(host, (dt) => { g.step(dt, 0.45 * Math.sqrt((th + T0) / 293)); s.redraw(); });
    show();
  }

  // =====================================================================
  // 3) Allgemeines Gasgesetz: Spritze, Zustandsänderungen im p-V-Diagramm
  // =====================================================================
  function allgemein(host) {
    const NR = 1.0 * 50 / 293.15; // p · V / T in bar · ml / K (50 ml, 1,0 bar, 20 °C)
    const body = frame(host, "Zustandsänderungen einer eingeschlossenen Luftmenge", "Spritze verschlossen · Gasmenge bleibt gleich");
    body.innerHTML = `
      <div class="ctrl">
        <label><input type="radio" name="zm" value="isotherm" data-m checked> isotherm ($T$ konstant)</label>
        <label><input type="radio" name="zm" value="isochor" data-m> isochor ($V$ konstant)</label>
        <label><input type="radio" name="zm" value="isobar" data-m> isobar ($p$ konstant)</label>
        <label><input type="radio" name="zm" value="frei" data-m> alles frei</label>
      </div>
      <div class="ctrl">
        <label>Volumen <input type="range" min="10" max="60" step="1" value="50" data-v><output data-vo></output></label>
        <label>Temperatur <input type="range" min="0" max="100" step="1" value="20" data-t><output data-to></output></label>
      </div>
      <canvas aria-label="Spritze mit Manometer und p-V-Diagramm mit Weg der Zustandsänderung"></canvas>
      <div class="ctrl">
        <button class="btn primary" data-mark>Zustand markieren</button>
        <button class="btn" data-reset>Zurück zu Zustand 1</button>
      </div>
      <div class="counts">${counter("Druck p", "p")}${counter("Volumen V", "v")}${counter("Temperatur T", "t")}${counter("p · V", "pv")}${counter("p · V / T", "pvt")}</div>`;
    const q = (s) => body.querySelector(s);
    let V = 50, th = 20, mode = "isotherm", pFix = 1;
    let path = [], marks = [];
    const g = gas(18, 3);
    const p = () => NR * (th + T0) / V;
    function reset() { V = 50; th = 20; path = [[V, p()]]; marks = [[V, p(), "1"]]; sync(); }
    function sync() {
      q("[data-v]").value = V; q("[data-t]").value = th;
      q("[data-v]").disabled = mode === "isochor" || mode === "isobar";
      q("[data-t]").disabled = mode === "isotherm";
      show();
    }
    const s = surface(q("canvas"), 1.75, (ctx, w, h) => {
      // links: Spritze waagerecht, Spitze rechts verschlossen, Manometer
      const x1 = w * 0.44, x0 = 18, cy = h * 0.5, ch = h * 0.2;
      const k = (x1 - x0 - 40) / 60, xp = x1 - V * k;
      ctx.fillStyle = waterColor(th * 0.8, 0.25); ctx.fillRect(xp, cy, x1 - xp, ch);
      g.draw(ctx, xp + 2, cy + 2, x1 - xp - 4, ch - 4, css("--accent-2"), 3);
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.lineTo(x1, cy + ch); ctx.lineTo(x0, cy + ch); ctx.stroke();
      ctx.fillStyle = css("--muted"); ctx.fillRect(xp - 8, cy + 2, 8, ch - 4);
      ctx.fillStyle = css("--soft"); ctx.strokeStyle = css("--fg"); ctx.lineWidth = 1.2;
      ctx.fillRect(x0 - 10, cy + ch / 2 - 4, xp - 8 - x0 + 10, 8); ctx.strokeRect(x0 - 10, cy + ch / 2 - 4, xp - 8 - x0 + 10, 8);
      ctx.fillStyle = css("--muted"); ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.strokeStyle = css("--muted"); ctx.lineWidth = 1;
      for (let v = 0; v <= 60; v += 10) { const x = x1 - v * k; ctx.beginPath(); ctx.moveTo(x, cy + ch + 4); ctx.lineTo(x, cy + ch + 10); ctx.stroke(); ctx.fillText(String(v), x, cy + ch + 12); }
      ctx.fillText("V in ml", (x0 + x1) / 2, cy + ch + 26);
      const mx = x1 - 22, mr = Math.min(h * 0.13, 40), my = cy - mr - 16;
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(mx, cy); ctx.lineTo(mx, my + mr); ctx.stroke();
      dial(ctx, mx, my, mr, p(), 7, 1, "bar");
      ctx.fillStyle = css("--fg"); ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText("ϑ = " + de(th, 0) + " °C", x0, 10);
      // rechts: p-V-Diagramm mit Isotherme und Weg
      const { X, Y } = axes(ctx, { x: w * 0.56, y: 18, w: w * 0.41, h: h - 56 }, { x0: 0, x1: 60, y0: 0, y1: 7, dx: 10, dy: 1, xl: "V in ml", yl: "p in bar" });
      ctx.save();
      ctx.strokeStyle = css("--muted"); ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.beginPath();
      for (let v = 8; v <= 60; v += 0.5) { const pp = NR * (th + T0) / v; if (pp > 7) continue; ctx.lineTo(X(v), Y(pp)); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = css("--fres"); ctx.lineWidth = 2.2; ctx.beginPath();
      path.forEach(([v, pp], i) => i ? ctx.lineTo(X(v), Y(pp)) : ctx.moveTo(X(v), Y(pp)));
      ctx.stroke();
      marks.forEach(([v, pp, l]) => {
        ctx.fillStyle = css("--fg"); ctx.beginPath(); ctx.arc(X(v), Y(pp), 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = "600 13px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillText(l, X(v) + 6, Y(pp) - 3);
      });
      ctx.fillStyle = css("--fgeg"); ctx.beginPath(); ctx.arc(X(V), Y(p()), 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    function show() {
      q("[data-vo]").textContent = de(V, 1) + " ml";
      q("[data-to]").textContent = de(th, 0) + " °C";
      setCount(body, "p", de(p(), 2) + " bar");
      setCount(body, "v", de(V, 1) + " ml");
      setCount(body, "t", de(th + 273, 0) + " K");
      setCount(body, "pv", de(p() * V, 1) + " bar·ml");
      setCount(body, "pvt", de(p() * V / (th + 273), 3) + " bar·ml/K");
      s.redraw();
    }
    function step() {
      const last = path[path.length - 1];
      if (!last || Math.abs(last[0] - V) > 0.05 || Math.abs(last[1] - p()) > 0.005) path.push([V, p()]);
      if (path.length > 2000) path.shift();
      show();
    }
    body.querySelectorAll("[data-m]").forEach((r) => r.addEventListener("change", () => { mode = r.value; pFix = p(); sync(); }));
    q("[data-v]").addEventListener("input", () => { V = +q("[data-v]").value; step(); });
    q("[data-t]").addEventListener("input", () => {
      th = +q("[data-t]").value;
      if (mode === "isobar") {
        V = NR * (th + T0) / pFix;
        if (V > 60 || V < 10) { V = Math.max(10, Math.min(60, V)); th = pFix * V / NR - T0; q("[data-t]").value = th; }
        q("[data-v]").value = V;
      }
      step();
    });
    q("[data-mark]").addEventListener("click", () => {
      const names = ["1", "A", "2", "3", "4", "5", "6", "7"];
      marks.push([V, p(), names[marks.length] || "•"]); show();
    });
    q("[data-reset]").addEventListener("click", reset);
    animate(host, (dt) => { g.step(dt, 0.45 * Math.sqrt((th + T0) / 293)); s.redraw(); });
    reset();
    if (window.Phy) window.Phy.renderMath(body);
  }

  // =====================================================================
  // 4) Antiker Heißluft-Lift: Volumenarbeit W = p · ΔV
  // =====================================================================
  function lift(host) {
    const V1 = 40, A = 0.05, P0 = 100000, MK = 5, GG = 10; // l, m², Pa, kg, N/kg
    const VASEN = [["ohne Vase", 0], ["leere Vase (10 kg)", 10], ["gefüllte Vase (20 kg)", 20]];
    const body = frame(host, "Der antike Heißluft-Lift", "40 l Luft · Kolben 500 cm², 5 kg · g = 10 N/kg · Reibung vernachlässigt");
    body.innerHTML = `
      <div class="ctrl">
        <label>Last <select data-vase>${VASEN.map(([n], i) => `<option value="${i}"${i === 1 ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        <label>Luft im Kessel <input type="range" min="20" max="80" step="1" value="20" data-t><output data-to></output></label>
        <label><input type="checkbox" data-arrows checked> Kraftpfeile (maßstäblich)</label>
      </div>
      <canvas aria-label="Heißluft-Lift mit Kessel, Zylinder, Kolben und Vase sowie p-V-Diagramm"></canvas>
      <div class="counts">${counter("Druck der Luft p", "p")}${counter("Volumenzunahme ΔV", "dv")}${counter("Weg des Kolbens Δh", "dh")}${counter("Arbeit der Luft W = p · ΔV", "w")}${counter("Hubarbeit an der Vase", "wv")}${counter("Arbeit gegen die Außenluft", "wa")}</div>`;
    const q = (s) => body.querySelector(s);
    let th = 20, vi = 1;
    const mv = () => VASEN[vi][1];
    const p = () => P0 + (MK + mv()) * GG / A; // Pa
    const dV = () => V1 * ((th + T0) / (20 + T0) - 1); // l
    const dh = () => dV() / 1000 / A; // m
    const g = gas(22, 17);
    const s = surface(q("canvas"), 1.6, (ctx, w, h) => {
      // links: Kessel unten, Rohr, Zylinder mit Kolben und Vase
      const cx = w * 0.24, base = h - 14;
      const kr = Math.min(w * 0.11, h * 0.17), ky = base - 26 - kr;
      // Feuer
      const fl = (th - 20) / 60;
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = `rgba(230,${Math.round(120 + 40 * Math.abs(i) / 2)},30,${0.25 + 0.6 * fl})`;
        ctx.beginPath(); ctx.moveTo(cx + i * 12 - 7, base); ctx.quadraticCurveTo(cx + i * 12, base - 10 - 18 * fl * (1 - Math.abs(i) / 3), cx + i * 12 + 7, base); ctx.fill();
      }
      ctx.fillStyle = waterColor(th, 0.3); ctx.beginPath(); ctx.arc(cx, ky, kr, 0, Math.PI * 2); ctx.fill();
      g.draw(ctx, cx - kr * 0.6, ky - kr * 0.6, kr * 1.2, kr * 1.2, css("--accent-2"), 2.6);
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, ky, kr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = css("--muted"); ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText("Kessel", cx + kr + 6, ky);
      // Zylinder über dem Kessel
      const zw = kr * 1.1, zTop = 18, zBot = ky - kr - 6, scale = (zBot - zTop) * 0.5 / 0.25; // 25 cm Hub = halbe Zylinderhöhe
      const y0 = zBot - (zBot - zTop) * 0.3; // Kolben im kalten Zustand
      const yk = y0 - dh() * scale;
      ctx.fillStyle = waterColor(th, 0.22); ctx.fillRect(cx - zw / 2, yk, zw, zBot - yk);
      ctx.fillStyle = css("--fres"); ctx.globalAlpha = 0.35; ctx.fillRect(cx - zw / 2, yk, zw, y0 - yk); ctx.globalAlpha = 1;
      ctx.strokeStyle = css("--fg"); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx - zw / 2, zTop); ctx.lineTo(cx - zw / 2, zBot); ctx.lineTo(cx - 5, zBot); ctx.lineTo(cx - 5, ky - kr); ctx.moveTo(cx + 5, ky - kr); ctx.lineTo(cx + 5, zBot); ctx.lineTo(cx + zw / 2, zBot); ctx.lineTo(cx + zw / 2, zTop); ctx.stroke();
      // Kolben, Plattform, Vase
      ctx.fillStyle = css("--muted"); ctx.fillRect(cx - zw / 2 + 2, yk - 8, zw - 4, 8);
      ctx.fillRect(cx - 3, yk - 26, 6, 18); ctx.fillRect(cx - zw * 0.45, yk - 30, zw * 0.9, 4);
      if (mv() > 0) {
        const vh = 26, vy = yk - 30;
        ctx.fillStyle = mv() > 10 ? css("--fres") : css("--soft"); ctx.strokeStyle = css("--fg"); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx - 7, vy); ctx.quadraticCurveTo(cx - 16, vy - vh * 0.5, cx - 6, vy - vh); ctx.lineTo(cx + 6, vy - vh); ctx.quadraticCurveTo(cx + 16, vy - vh * 0.5, cx + 7, vy); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // Höhenmarke
      ctx.strokeStyle = css("--fgeg"); ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx + zw / 2 + 4, y0); ctx.lineTo(cx + zw / 2 + 30, y0); ctx.moveTo(cx + zw / 2 + 4, yk); ctx.lineTo(cx + zw / 2 + 30, yk); ctx.stroke(); ctx.setLineDash([]);
      if (dh() > 0.005) {
        ctx.fillStyle = css("--fgeg"); ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText("Δh = " + de(dh() * 100, 1) + " cm", cx + zw / 2 + 32, (y0 + yk) / 2);
      }
      // Kraftpfeile am Kolben: Länge proportional zur Kraft
      if (q("[data-arrows]").checked) {
        const L = Math.min(110, h * 0.32) / (p() * A); // px pro N
        const ax = cx - zw / 2 - 14;
        arrowV(ctx, ax, yk + 4, yk + 4 - p() * A * L, css("--f1"), "Luft innen " + de(p() * A, 0) + " N");
        arrowV(ctx, cx + zw / 2 + 40, yk - 40 - P0 * A * L, yk - 40, css("--fgeg"), "Außenluft " + de(P0 * A, 0) + " N", true);
        const fg = (MK + mv()) * GG;
        arrowV(ctx, cx + zw / 2 + 14, yk - 34, yk - 34 + fg * L, css("--fn"), "", true);
        ctx.fillStyle = css("--fn"); ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
        ctx.fillText("Gewichtskraft " + de(fg, 0) + " N", cx + zw / 2 + 4, yk - 26 + fg * L);
      }
      // rechts: p-V-Diagramm mit Fläche W
      const { X, Y } = axes(ctx, { x: w * 0.62, y: 18, w: w * 0.35, h: h - 56 }, { x0: 0, x1: 50, y0: 0, y1: 1200, dx: 10, dy: 200, xl: "V in l", yl: "p in hPa" });
      const ph = p() / 100;
      ctx.fillStyle = css("--fres"); ctx.globalAlpha = 0.35;
      ctx.fillRect(X(V1), Y(ph), X(V1 + dV()) - X(V1), Y(0) - Y(ph)); ctx.globalAlpha = 1;
      ctx.strokeStyle = css("--fres"); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(V1), Y(ph)); ctx.lineTo(X(V1 + dV()), Y(ph)); ctx.stroke();
      ctx.fillStyle = css("--fg"); ctx.beginPath(); ctx.arc(X(V1), Y(ph), 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = css("--fgeg"); ctx.beginPath(); ctx.arc(X(V1 + dV()), Y(ph), 3.5, 0, Math.PI * 2); ctx.fill();
      if (dV() > 1) {
        ctx.fillStyle = css("--fg"); ctx.font = "600 12px system-ui, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText("Fläche = W", X(V1) - 4, Y(ph / 2));
      }
    });
    function show() {
      q("[data-to]").textContent = de(th, 0) + " °C";
      setCount(body, "p", de(p() / 100, 0) + " hPa");
      setCount(body, "dv", de(dV(), 2) + " l");
      setCount(body, "dh", de(dh() * 100, 1) + " cm");
      setCount(body, "w", de(p() * dV() / 1000, 0) + " J");
      setCount(body, "wv", de(mv() * GG * dh(), 1) + " J");
      setCount(body, "wa", de(P0 * dV() / 1000, 0) + " J");
      s.redraw();
    }
    q("[data-t]").addEventListener("input", () => { th = +q("[data-t]").value; show(); });
    q("[data-vase]").addEventListener("change", () => { vi = +q("[data-vase]").value; show(); });
    q("[data-arrows]").addEventListener("change", show);
    animate(host, (dt) => { g.step(dt, 0.4 * Math.sqrt((th + T0) / 293)); s.redraw(); });
    show();
  }

  // =====================================================================
  // 5) Modellversuch zur Dampfmaschine: Kessel, Dreiwegehahn, Kolbenprober, Becherglas
  // =====================================================================
  function dampf(host) {
    const A = 8e-4, GG = 10; // Kolbenfläche in m² (8 cm²), Ortsfaktor in N/kg
    const VMAX = 100, PMAX = 50; // ml; hPa (50 hPa entsprechen etwa 50 cm Wassersäule im Sicherheitsrohr)
    // 1 ml Dampf (0,6 mg) gibt beim Kondensieren und Abkühlen etwa 1,5 J an 100 g Wasser ab
    const DT_ML = 1.5 / (4.19 * 100);
    const body = frame(host, "Modell der Dampfmaschine", "Dreiwegehahn anklicken · Zeitraffer · ohne Reibung · g = 10 N/kg");
    body.innerHTML = `
      <div class="ctrl">
        <button class="btn primary" data-heiz>Heizplatte einschalten</button>
        <button class="btn" data-hahn>Hahn drehen</button>
        <label>Kolben mit Massestück <select data-m><option value="0.1">100 g</option><option value="0.2" selected>200 g</option><option value="0.3">300 g</option></select></label>
      </div>
      <div class="ctrl">
        <label><input type="checkbox" data-auto> Hahn dreht sich von selbst</label>
        <label><input type="checkbox" data-lab checked> Beschriftung</label>
        <button class="btn" data-neu>Zurücksetzen</button>
      </div>
      <canvas aria-label="Modellversuch: Kessel auf Heizplatte, Dreiwegehahn, Kolbenprober mit Massestück, Becherglas mit kaltem Wasser und Sicherheitsrohr"></canvas>
      <div class="counts">${counter("Kolbenprober verbunden mit", "h")}${counter("Kolben", "k")}${counter("Überdruck im Kessel", "p")}${counter("Wasser im Becherglas", "t")}${counter("Massestück gehoben", "n")}${counter("Hubarbeit insgesamt", "w")}</div>`;
    const q = (s) => body.querySelector(s);
    let st;
    const neu = () => { st = { an: false, glut: 0, p: 0, V: 0, zu: "kessel", tw: 20, n: 0, W: 0, voll: false, fl: 0, ueber: 0, naht: 0, t: 0, blase: 0 }; };
    const m = () => +q("[data-m]").value;
    const need = () => m() * GG / A / 100; // Überdruck in hPa, bei dem der Kolben schwebt
    function step(dt) {
      const s0 = st; s0.t += dt;
      s0.glut += ((s0.an ? 1 : 0) - s0.glut) * dt / (s0.an ? 1.5 : 3);
      const V0 = s0.V, pn = need();
      const zu = 4 * s0.glut - 3 * (1 - s0.glut); // Druckänderung im geschlossenen Kessel in hPa/s
      if (s0.zu === "kessel" && (s0.p >= pn || s0.V > 0)) {
        // Dampf strömt in den Kolbenprober: Kolben schwebt beim Druck pn
        const fluss = 20 * s0.glut - 8 * (1 - s0.glut) + 1.5 * (s0.p - pn);
        s0.V = Math.max(0, Math.min(VMAX, s0.V + fluss * dt));
        if ((s0.V >= VMAX && fluss > 0) || (s0.V <= 0 && fluss < 0)) s0.p += zu * dt;
        else s0.p += (pn - s0.p) * Math.min(1, 3 * dt);
      } else s0.p += zu * dt;
      if (s0.zu === "glas" && s0.V > 0) {
        // Dampf strömt ins kalte Wasser und kondensiert, Massestück schiebt den Kolben nach unten
        s0.V = Math.max(0, s0.V - 40 * dt);
        s0.tw = Math.min(95, s0.tw + (V0 - s0.V) * DT_ML);
      }
      s0.ueber = s0.p >= PMAX ? 1 : 0; // Sicherheitsrohr begrenzt den Druck
      if (s0.ueber) s0.naht = Math.min(1, s0.naht + dt / 6);
      s0.p = Math.max(0, Math.min(PMAX, s0.p));
      s0.fl = (s0.V - V0) / Math.max(dt, 1e-6);
      if (s0.V > V0) s0.W += pn * 100 * (s0.V - V0) * 1e-6;
      if (s0.V >= VMAX - 1 && !s0.voll) { s0.voll = true; s0.n++; }
      if (s0.V < VMAX / 2) s0.voll = false;
      if (q("[data-auto]").checked) {
        if (s0.zu === "kessel" && s0.V >= VMAX) s0.zu = "glas";
        else if (s0.zu === "glas" && s0.V <= 0) s0.zu = "kessel";
      }
    }
    let hahn = null;
    const s = surface(q("canvas"), 1.22, (ctx, w, h) => {
      // Koordinaten wie in der Aufbauskizze (y nach oben), Hahn bei (0 | 1.6)
      const u = Math.min(w / 11, h / 8.7), ox = w / 2 - 0.75 * u, oy = 6.15 * u;
      const X = (x) => ox + x * u, Y = (y) => oy - y * u;
      const line = (pts, col, lw, dash, off) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash || []); ctx.lineDashOffset = off || 0;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke(); ctx.setLineDash([]);
      };
      const box = (x1, y1, x2, y2, fill, stroke) => {
        ctx.beginPath(); ctx.rect(X(x1), Y(y2), (x2 - x1) * u, (y2 - y1) * u);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
      };
      const fg = css("--fg"), mu = css("--muted"), soft = css("--soft"), rohr = Math.max(4, u * 0.17);
      const wasser = waterColor(st.tw, 0.35), dampfF = "rgba(150,170,190,0.4)";
      ctx.lineCap = "butt"; ctx.lineJoin = "round";
      // Leitungen: Hülle, dann der Dampf darin
      const RK = [[3, 0.75], [3, 1.6], [0.25, 1.6]], RG = [[-0.25, 1.6], [-3, 1.6], [-3, -0.95]], RP = [[0, 1.8], [0, 2.3]];
      [RK, RG, RP].forEach((r) => { line(r, mu, rohr + 2.4); line(r, css("--bg"), rohr); });
      if (st.p > 0.5) line(RK, dampfF, rohr);
      if (st.V > 0) line(RP, dampfF, rohr);
      if (st.zu === "glas" && st.V > 0) line(RG, dampfF, rohr);
      // Strömung als wandernde Punkte
      const dots = (r) => { ctx.lineCap = "round"; line(r, css("--f1"), 3.4, [0.1, 11], -st.t * 45); ctx.lineCap = "butt"; };
      if (st.zu === "kessel" && st.fl > 0.5) { dots(RK); dots(RP); }
      if (st.zu === "glas" && st.fl < -0.5) { dots(RP.slice().reverse()); dots(RG); }
      // Kolbenprober mit Kolben und Massestück
      const yk = 2.4 + st.V / VMAX * 1.35;
      box(-0.42, 2.3, 0.42, yk, st.V > 0 ? dampfF : null);
      line([[-0.42, 4.15], [-0.42, 2.3], [0.42, 2.3], [0.42, 4.15]], fg, 1.8);
      for (let i = 0; i <= 5; i++) { const y = 2.4 + i * 0.27; line([[0.42, y], [0.3, y]], mu, 1); }
      box(-0.4, yk, 0.4, yk + 0.17, mu);
      line([[0, yk + 0.17], [0, yk + 1.85]], fg, 2.4);
      const mh = 0.26 + m() * 0.9;
      box(-0.45, yk + 1.85, 0.45, yk + 1.85 + mh, soft, fg);
      ctx.fillStyle = fg; ctx.font = `600 ${Math.max(9, u * 0.21)}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(Math.round(m() * 1000) + " g", X(0), Y(yk + 1.85 + mh / 2));
      // Bewegungspfeil neben dem Kolben
      if (Math.abs(st.fl) > 0.5) arrowV(ctx, X(-0.75), Y(st.fl > 0 ? 2.5 : 3.5), Y(st.fl > 0 ? 3.5 : 2.5), css("--fgeg"), "");
      // Dreiwegehahn: Bohrung verbindet oben mit rechts (Kessel) oder links (Becherglas)
      hahn = { x: X(0), y: Y(1.6), r: 0.32 * u };
      ctx.beginPath(); ctx.arc(hahn.x, hahn.y, hahn.r, 0, Math.PI * 2); ctx.fillStyle = css("--bg"); ctx.fill(); ctx.strokeStyle = css("--accent"); ctx.lineWidth = 2.4; ctx.stroke();
      const dir = st.zu === "kessel" ? 1 : -1;
      line([[0, 1.9], [0, 1.6], [dir * 0.3, 1.6]], css("--accent"), rohr * 0.8);
      // Becherglas mit kaltem Wasser und Thermometer
      box(-3.72, -1.5, -2, -0.4, wasser);
      line([[-3.72, 0.1], [-3.72, -1.5], [-2, -1.5], [-2, 0.1]], fg, 1.8);
      line([[-3, 0.1], [-3, -0.95]], mu, rohr + 2.4); line([[-3, 0.1], [-3, -0.95]], st.zu === "glas" && st.V > 0 ? "rgba(190,205,220,1)" : css("--bg"), rohr);
      if (st.zu === "glas" && st.V > 0) { // Dampfblasen, die im kalten Wasser verschwinden
        ctx.strokeStyle = css("--f1"); ctx.lineWidth = 1.2;
        for (let i = 0; i < 4; i++) { const f = (st.t * 1.6 + i / 4) % 1; ctx.beginPath(); ctx.arc(X(-3 + (i % 2 ? 0.18 : -0.18) * f), Y(-1.05 + 0.4 * f), Math.max(0.5, 0.11 * u * (1 - f)), 0, Math.PI * 2); ctx.stroke(); }
      }
      line([[-2.35, 0.8], [-2.35, -1.2]], mu, 5); line([[-2.35, 0.75], [-2.35, -1.2]], css("--bg"), 3);
      line([[-2.35, -1.2], [-2.35, -1 + Math.min(1, (st.tw - 10) / 50) * 1.6]], css("--fgeg"), 2.4);
      // Kessel auf der Heizplatte
      box(2, -1.75, 4, -1.45, st.glut > 0.02 ? `rgba(220,70,30,${0.15 + 0.7 * st.glut})` : soft, fg);
      ctx.save(); ctx.beginPath(); ctx.arc(X(3), Y(-0.55), 0.9 * u, 0, Math.PI * 2); ctx.clip();
      box(2, -1.6, 4, -0.55, waterColor(20 + 60 * st.glut, 0.35));
      if (st.p > 0.5) box(2, -0.55, 4, 0.5, dampfF);
      if (st.glut > 0.5) {
        ctx.strokeStyle = css("--accent-2"); ctx.lineWidth = 1.2;
        for (let i = 0; i < 9; i++) { const f = (st.t * (0.7 + (i % 3) * 0.2) + i * 0.37) % 1; ctx.beginPath(); ctx.arc(X(2.4 + ((i * 0.61) % 1) * 1.2), Y(-1.4 + 0.8 * f), 0.05 * u + 0.05 * u * f, 0, Math.PI * 2); ctx.stroke(); }
      }
      ctx.restore();
      ctx.strokeStyle = fg; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(X(3), Y(-0.55), 0.9 * u, 0, Math.PI * 2); ctx.stroke();
      box(2.72, 0.3, 3.62, 0.62, mu, fg);
      line([[3, 0.62], [3, 0.8]], mu, rohr + 2.4);
      // Sicherheitsrohr: Wassersäule steigt mit dem Überdruck, bei PMAX läuft das Rohr über
      const ST = [[3.38, -1.2], [3.38, 3.7], [4.9, 3.7], [4.9, 0.1]];
      line(ST, mu, rohr + 1.4); line(ST, css("--bg"), rohr - 1);
      const ys = -0.55 + st.p / PMAX * 4.25;
      line([[3.38, -1.2], [3.38, ys]], "rgba(60,130,220,0.75)", rohr - 1);
      if (st.ueber) line([[3.38, 3.7], [4.9, 3.7], [4.9, -1.2]], "rgba(60,130,220,0.75)", rohr - 1, [8, 6], -st.t * 60);
      if (st.naht > 0) box(4.45, -1.75, 5.35, -1.75 + 1.1 * st.naht, "rgba(60,130,220,0.35)");
      line([[4.45, 0.3], [4.45, -1.75], [5.35, -1.75], [5.35, 0.3]], fg, 1.8);
      // Beschriftung
      if (q("[data-lab]").checked) {
        ctx.fillStyle = mu; ctx.font = `${Math.max(9.5, Math.min(13, u * 0.23))}px system-ui, sans-serif`;
        const T = (t, x, y, al) => { ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; t.split("|").forEach((z, i) => ctx.fillText(z, X(x), Y(y) + i * Math.max(11, u * 0.28))); };
        T("Massestück", -0.6, yk + 1.85 + mh / 2, "right"); T("Kolbenprober", -1.05, 3.05, "right"); T("Dreiwegehahn", 0, 0.98);
        T("Becherglas mit|kaltem Wasser", -2.86, -1.85); T("Kessel auf|Heizplatte", 3, -2.05); T("Auffang-|gefäß", 4.9, -2.05); T("Sicherheitsrohr", 4.1, 4.05);
      }
    });
    function show() {
      setCount(body, "h", st.zu === "kessel" ? "Kessel" : "Becherglas");
      setCount(body, "k", st.fl > 0.5 ? "steigt" : st.fl < -0.5 ? "sinkt" : st.V >= VMAX ? "oben" : st.V <= 0 ? "unten" : "schwebt");
      setCount(body, "p", de(st.p, 0) + " hPa");
      setCount(body, "t", de(st.tw, 1) + " °C");
      setCount(body, "n", st.n + "-mal");
      setCount(body, "w", de(st.W, 2) + " J");
      q("[data-heiz]").textContent = st.an ? "Heizplatte ausschalten" : "Heizplatte einschalten";
      s.redraw();
    }
    const drehen = () => { st.zu = st.zu === "kessel" ? "glas" : "kessel"; show(); };
    const cv = q("canvas");
    const amHahn = (e) => { const r = cv.getBoundingClientRect(); return hahn && Math.hypot(e.clientX - r.left - hahn.x, e.clientY - r.top - hahn.y) < Math.max(26, hahn.r + 8); };
    cv.addEventListener("click", (e) => { if (amHahn(e)) drehen(); });
    cv.addEventListener("pointermove", (e) => { cv.style.cursor = amHahn(e) ? "pointer" : ""; });
    q("[data-hahn]").addEventListener("click", drehen);
    q("[data-heiz]").addEventListener("click", () => { st.an = !st.an; show(); });
    q("[data-neu]").addEventListener("click", () => { neu(); q("[data-auto]").checked = false; show(); });
    neu();
    animate(host, (dt) => { step(dt); show(); });
    show();
  }

  const ALL = { boyle, wasserbad, allgemein, lift, dampf };
  document.querySelectorAll("[data-sim]").forEach((host) => {
    const fn = ALL[host.dataset.sim];
    let opts = {};
    try { opts = host.dataset.opts ? JSON.parse(host.dataset.opts) : {}; } catch (e) { /* ungültige Optionen */ }
    if (fn) fn(host, opts);
  });
  window.SimsGas = ALL;
})();
