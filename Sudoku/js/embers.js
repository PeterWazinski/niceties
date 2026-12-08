// Dying sparks for a lost game in the Star Wars scheme (PRD 3.4): they break off the
// last wrong cell, sink slowly, cool from yellow over orange to a dull red and go out.
// The sad counterpart of shockwave.js, same shape: the environment (animation frame,
// clock, reduced-motion check, random) is injectable for unit tests.

const GRAVITY = 90;   // px / s², low: the sparks float down
const DRAG = 1.8;     // 1 / s, brakes the first burst

// colour over the life of a spark: hot, glowing, dying
const COLORS = ["255,214,140", "255,128,40", "170,40,30"];

// canvas: a <canvas> (or a stand-in with getContext/width/height/hidden).
// env (all optional): raf, caf, now, reducedMotion(), random(), count, duration.
export function createEmbers(canvas, env = {}) {
  const raf = env.raf || ((fn) => requestAnimationFrame(fn)),
        caf = env.caf || ((id) => cancelAnimationFrame(id)),
        now = env.now || (() => performance.now()),
        reducedMotion = env.reducedMotion || (() => false),
        random = env.random || Math.random,
        count = env.count || 90,
        duration = env.duration || 4200;

  let sparks = [], active = false, startedAt = 0, frameId = null, fired = 0, origin = { x: 0, y: 0 };

  const width = () => canvas.clientWidth || canvas.width;
  const height = () => canvas.clientHeight || canvas.height;

  function spawn() {
    sparks = [];
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2, v = 30 + random() * 220;
      sparks.push({
        vx: Math.cos(a) * v,                 // px / s
        vy: Math.sin(a) * v - 60,            // a little upwards first
        r: 1 + random() * 2.2,
        delay: random() * 0.5,               // s: they do not all break off at once
        life: 1.6 + random() * 2,            // s
        sway: random() * Math.PI * 2
      });
    }
  }

  const clear = (ctx) => ctx.clearRect(0, 0, canvas.width, canvas.height);

  function finish() {
    active = false;
    sparks = [];
    if (frameId !== null) { caf(frameId); frameId = null; }
    const ctx = canvas.getContext("2d");
    if (ctx) clear(ctx);
    canvas.hidden = true;
  }

  // One frame at `t` seconds. Positions are computed from `t`, not summed up per frame.
  function draw(ctx, t) {
    const fade = Math.min(1, (duration / 1000 - t) / 0.6);
    clear(ctx);
    for (const k of sparks) {
      const age = t - k.delay, lt = age / k.life;
      if (age < 0 || lt >= 1) continue;
      const braked = (1 - Math.exp(-DRAG * age)) / DRAG;
      const x = origin.x + k.vx * braked + Math.sin(k.sway + age * 2.5) * 6 * lt;
      const y = origin.y + k.vy * braked + (GRAVITY / DRAG) * (age - braked);
      const color = COLORS[Math.min(COLORS.length - 1, Math.floor(lt * COLORS.length))];
      const alpha = (1 - lt * lt) * fade;
      // a faint halo, then the core
      for (const [size, al] of [[3, 0.22], [1, 1]]) {
        ctx.beginPath();
        ctx.arc(x, y, k.r * size * (1 - 0.4 * lt), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color},${al * alpha})`;
        ctx.fill();
      }
    }
  }

  function frame() {
    frameId = null;
    const t = now() - startedAt;
    if (t >= duration) { finish(); return; }
    draw(canvas.getContext("2d"), t / 1000);
    frameId = raf(frame);
  }

  return {
    // at = { x, y } in CSS px (the wrong cell); default: the middle of the screen.
    // Returns true if the sparks were started.
    fire(at) {
      if (active || reducedMotion()) return false;
      canvas.hidden = false; // show first: a hidden canvas has no layout size
      const dpr = globalThis.devicePixelRatio || 1;
      canvas.width = Math.round((canvas.clientWidth || canvas.width) * Math.min(dpr, 2));
      canvas.height = Math.round((canvas.clientHeight || canvas.height) * Math.min(dpr, 2));
      const ctx = canvas.getContext("2d");
      if (ctx.setTransform) ctx.setTransform(canvas.width / (width() || 1), 0, 0, canvas.height / (height() || 1), 0, 0);
      origin = at && Number.isFinite(at.x) && Number.isFinite(at.y) ? { x: at.x, y: at.y } : { x: width() / 2, y: height() / 2 };
      spawn();
      active = true;
      startedAt = now();
      fired++;
      if (canvas.dataset) {
        canvas.dataset.fired = String(fired);
        canvas.dataset.origin = `${Math.round(origin.x)},${Math.round(origin.y)}`; // for tests
      }
      frameId = raf(frame);
      return true;
    },
    stop() { if (active) finish(); },
    isActive: () => active,
    sparkCount: () => sparks.length,
    firedCount: () => fired,
    origin: () => ({ ...origin })
  };
}
