// ============================================================
// CosmoPhysics Interactive Simulations v2
// Fixed: DPI-aware canvases, responsive sizing, all 5 simulations rewritten
// ============================================================
(function () {
  "use strict";

  // ============ Helpers ============

  // Detect if dark mode is active
  function isDark() {
    return document.body.classList.contains("dark");
  }

  // Setup high-DPI responsive canvas
  function setupCanvas(canvas) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(rect.width, 280);
    const cssH = Math.max(rect.height, 240);
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W: cssW, H: cssH, dpr };
  }

  function clearCtx(ctx, W, H) {
    ctx.clearRect(0, 0, W, H);
  }

  // Theme-aware colors
  function colors() {
    const dark = isDark();
    return {
      bg: dark ? "#14152a" : "#fafaff",
      panel: dark ? "#1a1b3a" : "#ffffff",
      text: dark ? "#e8e9f5" : "#0a0a0f",
      muted: dark ? "#a3a5bd" : "#44485c",
      brand: dark ? "#a78bfa" : "#3f1993",
      brand2: dark ? "#c4b5fd" : "#5e2fd2",
      accent: "#ffd84f",
      accent2: "#ff9d3d",
      red: "#e5484d",
      green: "#36c55b",
      blue: "#2f7ed8",
      grid: dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)"
    };
  }

  // ============================================================
  // SIMULATION 1: Simple Pendulum
  // ============================================================
  function initPendulum() {
    const canvas = document.getElementById("pendulum-canvas");
    if (!canvas) return;
    let setup = setupCanvas(canvas);

    let length = 2.0;
    let angle0 = 45 * Math.PI / 180;
    let mass = 1.0;
    let g = 9.8;
    let angle = angle0;
    let angularVel = 0;
    let running = false;
    let lastTime = 0;

    const lenEl = document.getElementById("pend-len");
    const angEl = document.getElementById("pend-ang");
    const massEl = document.getElementById("pend-mass");
    const gEl = document.getElementById("pend-g");
    const startBtn = document.getElementById("pend-start");
    const resetBtn = document.getElementById("pend-reset");

    function updateReadout() {
      const T = 2 * Math.PI * Math.sqrt(length / g);
      const els = ["pend-len-val", "pend-ang-val", "pend-mass-val", "pend-g-val", "pend-T", "pend-f", "pend-cur"];
      const vals = [
        length.toFixed(1),
        Math.round(angle0 * 180 / Math.PI),
        mass.toFixed(1),
        g.toFixed(1),
        T.toFixed(2),
        (1/T).toFixed(2),
        (angle * 180 / Math.PI).toFixed(1)
      ];
      vals.forEach((v, i) => {
        const el = document.getElementById(els[i]);
        if (el) el.textContent = v;
      });
    }

    [lenEl, angEl, massEl, gEl].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", function (e) {
        const v = parseFloat(e.target.value);
        if (el === lenEl) length = v;
        else if (el === angEl) {
          angle0 = v * Math.PI / 180;
          if (!running) { angle = angle0; angularVel = 0; }
        }
        else if (el === massEl) mass = v;
        else if (el === gEl) g = v;
        updateReadout();
        if (!running) draw();
      });
    });

    if (startBtn) {
      startBtn.addEventListener("click", function () {
        running = !running;
        startBtn.textContent = running ? "إيقاف مؤقت" : "تشغيل";
        if (running) {
          lastTime = performance.now();
          requestAnimationFrame(animate);
        }
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        running = false;
        if (startBtn) startBtn.textContent = "تشغيل";
        angle = angle0;
        angularVel = 0;
        draw();
        updateReadout();
      });
    }

    function animate(now) {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.03);
      lastTime = now;
      // RK2-ish step for stability (Euler tends to gain energy)
      const acc1 = -(g / length) * Math.sin(angle);
      const angleMid = angle + angularVel * dt * 0.5;
      const accMid = -(g / length) * Math.sin(angleMid);
      angularVel += accMid * dt;
      angle += angularVel * dt;
      draw();
      updateReadout();
      requestAnimationFrame(animate);
    }

    function draw() {
      const c = colors();
      const { ctx, W, H } = setup;
      clearCtx(ctx, W, H);
      // bg
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const pivotX = W / 2;
      const pivotY = 50;
      const maxLen = Math.min(W, H) - 100;
      const scale = Math.max(20, maxLen / 4.5); // 4m max
      const lenPx = length * scale;

      // ceiling with hatching
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pivotX - 70, pivotY);
      ctx.lineTo(pivotX + 70, pivotY);
      ctx.stroke();
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 1;
      for (let i = -70; i < 70; i += 12) {
        ctx.beginPath();
        ctx.moveTo(pivotX + i, pivotY);
        ctx.lineTo(pivotX + i - 8, pivotY - 8);
        ctx.stroke();
      }

      // arc trace
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, lenPx, Math.PI/2 - angle0, Math.PI/2 + angle0);
      ctx.stroke();
      ctx.setLineDash([]);

      // equilibrium line
      ctx.strokeStyle = c.grid;
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(pivotX, pivotY + lenPx + 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // bob position
      const bobX = pivotX + lenPx * Math.sin(angle);
      const bobY = pivotY + lenPx * Math.cos(angle);

      // string
      ctx.strokeStyle = c.muted;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(pivotX, pivotY);
      ctx.lineTo(bobX, bobY);
      ctx.stroke();

      // bob (mass-dependent size)
      const r = Math.max(8, 10 + mass * 4);
      const grad = ctx.createRadialGradient(bobX - r/3, bobY - r/3, r/6, bobX, bobY, r);
      grad.addColorStop(0, c.accent);
      grad.addColorStop(1, c.accent2);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bobX, bobY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 2;
      ctx.stroke();

      // pivot point
      ctx.fillStyle = c.brand;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 4, 0, Math.PI * 2);
      ctx.fill();

      // labels
      ctx.fillStyle = c.text;
      ctx.font = "600 12px Alexandria, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("L = " + length.toFixed(1) + " m", pivotX, H - 18);
      ctx.fillStyle = c.red;
      ctx.textAlign = "start";
      ctx.fillText("θ = " + (angle * 180 / Math.PI).toFixed(1) + "°", bobX + r + 6, bobY + 4);
    }

    function handleResize() {
      setup = setupCanvas(canvas);
      draw();
    }
    window.addEventListener("resize", handleResize);

    draw();
    updateReadout();
  }

  // ============================================================
  // SIMULATION 2: Projectile Motion
  // ============================================================
  function initProjectile() {
    const canvas = document.getElementById("proj-canvas");
    if (!canvas) return;
    let setup = setupCanvas(canvas);

    let v0 = 30, angleDeg = 45, g = 9.8;
    let trajectory = [];
    let projPos = null;
    let running = false;
    let lastTime = 0;
    let allTrajectories = [];

    const vEl = document.getElementById("proj-v");
    const angEl = document.getElementById("proj-ang");
    const gEl = document.getElementById("proj-g");
    const fireBtn = document.getElementById("proj-fire");
    const clearBtn = document.getElementById("proj-clear");

    function updateReadout() {
      const ang = angleDeg * Math.PI / 180;
      const Hmax = (v0 * v0 * Math.sin(ang) * Math.sin(ang)) / (2 * g);
      const R = (v0 * v0 * Math.sin(2 * ang)) / g;
      const t = (2 * v0 * Math.sin(ang)) / g;
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set("proj-v-val", v0);
      set("proj-ang-val", angleDeg);
      set("proj-g-val", g.toFixed(1));
      set("proj-H", Hmax.toFixed(2));
      set("proj-R", R.toFixed(2));
      set("proj-t", t.toFixed(2));
    }

    [vEl, angEl, gEl].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", function (e) {
        const v = e.target.value;
        if (el === vEl) v0 = parseInt(v);
        else if (el === angEl) angleDeg = parseInt(v);
        else if (el === gEl) g = parseFloat(v);
        updateReadout();
        drawStatic();
      });
    });

    if (fireBtn) {
      fireBtn.addEventListener("click", function () {
        if (running) return;
        const ang = angleDeg * Math.PI / 180;
        trajectory = [];
        projPos = { x: 0, y: 0, vx: v0 * Math.cos(ang), vy: v0 * Math.sin(ang) };
        running = true;
        lastTime = performance.now();
        requestAnimationFrame(animate);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        running = false;
        allTrajectories = [];
        projPos = null;
        drawStatic();
      });
    }

    function animate(now) {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.03);
      lastTime = now;
      projPos.vy -= g * dt;
      projPos.x += projPos.vx * dt;
      projPos.y += projPos.vy * dt;
      trajectory.push({ x: projPos.x, y: projPos.y });
      if (projPos.y < 0) {
        running = false;
        allTrajectories.push(trajectory.slice());
        if (allTrajectories.length > 5) allTrajectories.shift();
        projPos = null;
      }
      drawStatic();
      requestAnimationFrame(animate);
    }

    function drawStatic() {
      const c = colors();
      const { ctx, W, H } = setup;
      clearCtx(ctx, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const groundY = H - 40;

      // ground
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, groundY);
      ctx.lineTo(W - 20, groundY);
      ctx.stroke();
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 1;
      for (let x = 20; x < W - 20; x += 12) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x - 6, groundY - 7);
        ctx.stroke();
      }

      // launcher
      const launchX = 50;
      ctx.fillStyle = c.brand;
      ctx.fillRect(launchX - 8, groundY - 12, 16, 12);
      ctx.save();
      ctx.translate(launchX, groundY - 6);
      ctx.rotate(-angleDeg * Math.PI / 180);
      ctx.fillStyle = c.brand2;
      ctx.fillRect(0, -5, 28, 10);
      ctx.restore();

      // scale calc
      const ang = angleDeg * Math.PI / 180;
      const R = (v0 * v0 * Math.sin(2 * ang)) / g;
      const Hmax = (v0 * v0 * Math.sin(ang) * Math.sin(ang)) / (2 * g);
      const maxX = Math.max(R, 10);
      const maxY = Math.max(Hmax, 5);
      const sx = (W - 80) / maxX;
      const sy = (H - 80) / Math.max(maxY, maxX * 0.5);
      const scale = Math.min(sx, sy) * 0.95;

      // previous trajectories
      allTrajectories.forEach((traj) => {
        ctx.strokeStyle = "rgba(94, 47, 210, 0.25)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        traj.forEach((p, i) => {
          const px = launchX + p.x * scale;
          const py = groundY - p.y * scale;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
      });

      // current trajectory
      if (trajectory.length > 1) {
        ctx.strokeStyle = c.red;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        trajectory.forEach((p, i) => {
          const px = launchX + p.x * scale;
          const py = groundY - p.y * scale;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // projectile
      if (projPos) {
        const px = launchX + projPos.x * scale;
        const py = groundY - projPos.y * scale;
        const grad = ctx.createRadialGradient(px - 3, py - 3, 2, px, py, 10);
        grad.addColorStop(0, c.accent);
        grad.addColorStop(1, c.accent2);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = c.brand;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // labels
      ctx.fillStyle = c.muted;
      ctx.font = "11px Alexandria, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("المسافة (m)", W - 90, groundY + 20);
      ctx.save();
      ctx.translate(15, 80);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("الارتفاع (m)", 0, 0);
      ctx.restore();
    }

    function handleResize() {
      setup = setupCanvas(canvas);
      drawStatic();
    }
    window.addEventListener("resize", handleResize);

    drawStatic();
    updateReadout();
  }

  // ============================================================
  // SIMULATION 3: Wave Interference
  // ============================================================
  function initWaveInterference() {
    const canvas = document.getElementById("wave-canvas");
    if (!canvas) return;
    let setup = setupCanvas(canvas);

    let f1 = 2.0, f2 = 2.0, phase = 0, amp = 1.0;
    let time = 0;
    let lastTime = performance.now();

    const f1El = document.getElementById("wave-f1");
    const f2El = document.getElementById("wave-f2");
    const phEl = document.getElementById("wave-phase");
    const ampEl = document.getElementById("wave-amp");

    function updateReadout() {
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set("wave-f1-val", f1.toFixed(1));
      set("wave-f2-val", f2.toFixed(1));
      set("wave-phase-val", phase.toFixed(1));
      set("wave-amp-val", amp.toFixed(1));
      const sameFreq = Math.abs(f1 - f2) < 0.05;
      let type, result;
      if (sameFreq) {
        if (Math.abs(phase) < 0.3) {
          type = "تداخل بنّاء";
          result = (2 * amp).toFixed(2);
        } else if (Math.abs(Math.abs(phase) - Math.PI) < 0.3) {
          type = "تداخل هدّام";
          result = "0.00";
        } else {
          type = "تداخل جزئي";
          result = (2 * amp * Math.abs(Math.cos(phase / 2))).toFixed(2);
        }
      } else {
        type = "نبضات (Beats)";
        result = "متغير";
      }
      set("wave-type", type);
      set("wave-result", result);
    }

    [[f1El, "f1"], [f2El, "f2"], [phEl, "phase"], [ampEl, "amp"]].forEach(([el, name]) => {
      if (!el) return;
      el.addEventListener("input", function (e) {
        const v = parseFloat(e.target.value);
        if (name === "f1") f1 = v;
        else if (name === "f2") f2 = v;
        else if (name === "phase") phase = v;
        else if (name === "amp") amp = v;
        updateReadout();
      });
    });

    function animate(now) {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      time += dt;
      draw();
      requestAnimationFrame(animate);
    }

    function draw() {
      const c = colors();
      const { ctx, W, H } = setup;
      clearCtx(ctx, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const cy = H / 2;
      const padding = 30;
      const usableW = W - 2 * padding;
      const ampPx = amp * 50;

      // axis
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, cy);
      ctx.lineTo(W - padding, cy);
      ctx.stroke();

      // wave 1 (red)
      ctx.strokeStyle = c.red;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = i / 200;
        const x = padding + t * usableW;
        const phaseArg = 2 * Math.PI * f1 * t * 3 - time * f1 * 2;
        const y = cy - ampPx * Math.sin(phaseArg);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // wave 2 (blue)
      ctx.strokeStyle = c.blue;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = i / 200;
        const x = padding + t * usableW;
        const phaseArg = 2 * Math.PI * f2 * t * 3 - time * f2 * 2 + phase;
        const y = cy - ampPx * Math.sin(phaseArg);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      // sum (bold purple)
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const t = i / 200;
        const x = padding + t * usableW;
        const y1 = ampPx * Math.sin(2 * Math.PI * f1 * t * 3 - time * f1 * 2);
        const y2 = ampPx * Math.sin(2 * Math.PI * f2 * t * 3 - time * f2 * 2 + phase);
        const y = cy - (y1 + y2);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // legend
      ctx.font = "600 11px Alexandria, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = c.red;
      ctx.fillText("— الموجة 1", 12, 18);
      ctx.fillStyle = c.blue;
      ctx.fillText("— الموجة 2", 12, 34);
      ctx.fillStyle = c.brand;
      ctx.fillText("— المجموع", 12, 50);
    }

    function handleResize() {
      setup = setupCanvas(canvas);
    }
    window.addEventListener("resize", handleResize);

    requestAnimationFrame(animate);
    updateReadout();
  }

  // ============================================================
  // SIMULATION 4: Doppler Effect
  // ============================================================
  function initDoppler() {
    const canvas = document.getElementById("doppler-canvas");
    if (!canvas) return;
    let setup = setupCanvas(canvas);

    let vs = 100;
    let f = 440;
    let vw = 340;
    let sourceX = 0;
    let sourceStartX = 0;
    let waves = [];
    let time = 0;
    let lastEmit = 0;
    let running = false;
    let lastTime = 0;

    const vsEl = document.getElementById("dop-vs");
    const fEl = document.getElementById("dop-f");
    const vwEl = document.getElementById("dop-vw");
    const startBtn = document.getElementById("dop-start");
    const resetBtn = document.getElementById("dop-reset");

    function reset() {
      const { W } = setup;
      sourceX = W * 0.2;
      sourceStartX = sourceX;
      waves = [];
      time = 0;
      lastEmit = 0;
    }

    function updateReadout() {
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set("dop-vs-val", vs);
      set("dop-f-val", f);
      set("dop-vw-val", vw);
      const mach = Math.abs(vs) / vw;
      set("dop-mach", mach.toFixed(2));
      // Right observer (source moving right toward right observer)
      const fRight = vs >= 0 ? f * vw / Math.max(vw - vs, 1) : f * vw / (vw + Math.abs(vs));
      const fLeft = vs >= 0 ? f * vw / (vw + vs) : f * vw / Math.max(vw - Math.abs(vs), 1);
      set("dop-right", Math.round(fRight));
      set("dop-left", Math.round(fLeft));
    }

    [vsEl, fEl, vwEl].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", function (e) {
        const v = e.target.value;
        if (el === vsEl) vs = parseInt(v);
        else if (el === fEl) f = parseInt(v);
        else if (el === vwEl) vw = parseInt(v);
        updateReadout();
        if (!running) draw();
      });
    });

    if (startBtn) {
      startBtn.addEventListener("click", function () {
        running = !running;
        startBtn.textContent = running ? "إيقاف مؤقت" : "تشغيل";
        if (running) {
          lastTime = performance.now();
          requestAnimationFrame(animate);
        }
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        running = false;
        if (startBtn) startBtn.textContent = "تشغيل";
        reset();
        draw();
      });
    }

    function animate(now) {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.03);
      lastTime = now;
      time += dt;
      // pixels-per-second for source motion (scaled visually)
      const motionScale = 1.2;
      sourceX += vs * dt * motionScale;
      const { W } = setup;
      if (sourceX > W - 40) { sourceX = W - 40; running = false; if (startBtn) startBtn.textContent = "تشغيل"; }
      if (sourceX < 40) { sourceX = 40; running = false; if (startBtn) startBtn.textContent = "تشغيل"; }
      // emit waves at frequency f (but capped to avoid thousands)
      const visualF = Math.min(f, 4);
      const emitInterval = 1 / visualF;
      while (time - lastEmit > emitInterval) {
        lastEmit += emitInterval;
        waves.push({ x: sourceX, y: setup.H / 2, age: 0 });
      }
      waves.forEach((w) => { w.age += dt; });
      const maxR = Math.max(setup.W, setup.H);
      waves = waves.filter((w) => w.age * vw * 1.2 < maxR);
      draw();
      requestAnimationFrame(animate);
    }

    function draw() {
      const c = colors();
      const { ctx, W, H } = setup;
      clearCtx(ctx, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const cy = H / 2;

      // ground line
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, cy);
      ctx.lineTo(W - 20, cy);
      ctx.stroke();

      // waves
      const scale = 1.2;
      waves.forEach((w) => {
        const r = w.age * vw * scale;
        if (r > W) return;
        const alpha = Math.max(0.1, 0.7 - r / W);
        ctx.strokeStyle = "rgba(167, 139, 250, " + alpha + ")";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // source
      const grad = ctx.createRadialGradient(sourceX - 4, cy - 4, 2, sourceX, cy, 14);
      grad.addColorStop(0, c.accent);
      grad.addColorStop(1, c.red);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sourceX, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 2;
      ctx.stroke();

      // velocity arrow
      if (vs !== 0) {
        const arrLen = Math.sign(vs) * Math.min(50, Math.abs(vs) * 0.25);
        ctx.strokeStyle = c.brand;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sourceX, cy - 24);
        ctx.lineTo(sourceX + arrLen, cy - 24);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sourceX + arrLen, cy - 24);
        ctx.lineTo(sourceX + arrLen - Math.sign(vs) * 7, cy - 29);
        ctx.lineTo(sourceX + arrLen - Math.sign(vs) * 7, cy - 19);
        ctx.closePath();
        ctx.fillStyle = c.brand;
        ctx.fill();
      }

      // observers
      ctx.fillStyle = c.blue;
      ctx.font = "600 11px Alexandria, sans-serif";
      ctx.textAlign = "center";
      ctx.beginPath();
      ctx.arc(30, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.fillText("يسار", 30, cy + 25);
      ctx.fillStyle = c.blue;
      ctx.beginPath();
      ctx.arc(W - 30, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c.text;
      ctx.fillText("يمين", W - 30, cy + 25);

      // source label
      ctx.fillStyle = c.text;
      ctx.font = "600 11px Alexandria, sans-serif";
      ctx.fillText("المصدر", sourceX, cy - 32);
    }

    function handleResize() {
      setup = setupCanvas(canvas);
      reset();
      draw();
    }
    window.addEventListener("resize", handleResize);

    reset();
    draw();
    updateReadout();
  }

  // ============================================================
  // SIMULATION 5: Quantum Well
  // ============================================================
  function initQuantumWell() {
    const canvas = document.getElementById("qw-canvas");
    if (!canvas) return;
    let setup = setupCanvas(canvas);

    let width_nm = 1.0;
    let V_depth = 10;
    let n_level = 1;
    let showProb = false;
    let time = 0;
    let lastTime = performance.now();

    const wEl = document.getElementById("qw-w");
    const vEl = document.getElementById("qw-v");
    const nEl = document.getElementById("qw-n");
    const probBtn = document.getElementById("qw-show-prob");

    function updateReadout() {
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const E1 = 0.376 / (width_nm * width_nm);
      const En = E1 * n_level * n_level;
      const maxLevels = Math.max(1, Math.floor(Math.sqrt(V_depth / E1)));
      set("qw-w-val", width_nm.toFixed(1));
      set("qw-v-val", V_depth.toFixed(1));
      set("qw-n-val", n_level);
      set("qw-E", En.toFixed(3));
      set("qw-levels", Math.max(1, maxLevels));
      set("qw-nodes", n_level - 1);
    }

    [wEl, vEl, nEl].forEach((el) => {
      if (!el) return;
      el.addEventListener("input", function (e) {
        const v = e.target.value;
        if (el === wEl) width_nm = parseFloat(v);
        else if (el === vEl) V_depth = parseFloat(v);
        else if (el === nEl) n_level = parseInt(v);
        const E1 = 0.376 / (width_nm * width_nm);
        const maxN = Math.max(1, Math.floor(Math.sqrt(V_depth / E1)));
        if (n_level > maxN) n_level = maxN;
        if (nEl) nEl.max = maxN;
        updateReadout();
      });
    });

    if (probBtn) {
      probBtn.addEventListener("click", function () {
        showProb = !showProb;
        probBtn.textContent = showProb ? "إظهار ψ" : "إظهار |ψ|²";
      });
    }

    function animate(now) {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      time += dt;
      draw();
      requestAnimationFrame(animate);
    }

    function draw() {
      const c = colors();
      const { ctx, W, H } = setup;
      clearCtx(ctx, W, H);
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      const wellX1 = Math.max(120, W * 0.18);
      const wellX2 = W - wellX1;
      const wellWpx = wellX2 - wellX1;
      const baseY = H - 50;
      const V_scale = Math.max(8, (H - 100) / Math.max(V_depth, 5));

      // potential well walls
      ctx.strokeStyle = c.brand;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(40, baseY);
      ctx.lineTo(wellX1, baseY);
      ctx.moveTo(wellX1, baseY);
      ctx.lineTo(wellX1, baseY - V_depth * V_scale);
      ctx.moveTo(wellX2, baseY);
      ctx.lineTo(wellX2, baseY - V_depth * V_scale);
      ctx.moveTo(wellX2, baseY);
      ctx.lineTo(W - 20, baseY);
      ctx.stroke();

      // hatching
      ctx.strokeStyle = c.grid;
      ctx.lineWidth = 1;
      for (let y = baseY - V_depth * V_scale; y < baseY; y += 8) {
        ctx.beginPath();
        ctx.moveTo(wellX1, y);
        ctx.lineTo(wellX1 - 6, y + 6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wellX2, y);
        ctx.lineTo(wellX2 + 6, y + 6);
        ctx.stroke();
      }

      // energy level
      const E1 = 0.376 / (width_nm * width_nm);
      const En = E1 * n_level * n_level;
      const E_y = baseY - En * V_scale;

      // energy level line
      ctx.strokeStyle = c.red;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(wellX1, E_y);
      ctx.lineTo(wellX2, E_y);
      ctx.stroke();
      ctx.setLineDash([]);

      // wave function
      const ampPx = Math.min(60, (V_depth * V_scale) / Math.max(2, n_level));
      ctx.strokeStyle = showProb ? c.green : c.brand2;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const samples = 200;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = wellX1 + t * wellWpx;
        const phase = t * n_level * Math.PI;
        let psi = Math.sin(phase);
        let y;
        if (showProb) {
          y = E_y - ampPx * 0.8 * psi * psi;
        } else {
          y = E_y - ampPx * psi * Math.cos(time * 2);
        }
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // E label
      ctx.fillStyle = c.red;
      ctx.font = "600 12px Alexandria, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("E" + n_level + " = " + En.toFixed(2) + " eV", wellX1 - 5, E_y + 4);

      // axes labels
      ctx.fillStyle = c.muted;
      ctx.font = "11px Alexandria, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("x = 0", wellX1, baseY + 18);
      ctx.fillText("x = L", wellX2, baseY + 18);
      ctx.save();
      ctx.translate(15, baseY - V_depth * V_scale / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText("الطاقة (eV)", 0, 0);
      ctx.restore();

      // legend
      ctx.textAlign = "left";
      ctx.fillStyle = showProb ? c.green : c.brand2;
      ctx.font = "600 12px Alexandria, sans-serif";
      ctx.fillText(showProb ? "|ψ|² — كثافة الاحتمال" : "ψ — دالة الموجة", 60, 30);
      ctx.fillStyle = c.red;
      ctx.fillText("المستوى n = " + n_level, 60, 50);
    }

    function handleResize() {
      setup = setupCanvas(canvas);
    }
    window.addEventListener("resize", handleResize);

    requestAnimationFrame(animate);
    updateReadout();
  }

  // ============================================================
  // Initialize all
  // ============================================================
  function initAll() {
    initPendulum();
    initProjectile();
    initWaveInterference();
    initDoppler();
    initQuantumWell();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAll);
  } else {
    initAll();
  }
})();
