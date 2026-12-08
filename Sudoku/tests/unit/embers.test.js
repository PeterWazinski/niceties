import test from "node:test";
import assert from "node:assert/strict";
import { createEmbers } from "../../js/embers.js";

function fakeCanvas() {
  const dots = [];
  const ctx = {
    dots, fillStyle: "",
    clearRect() { dots.length = 0; },
    setTransform() {},
    beginPath() {}, fill() {},
    arc(x, y) { dots.push({ x, y }); }
  };
  return { width: 400, height: 800, clientWidth: 400, clientHeight: 800, hidden: true, dataset: {}, ctx, getContext() { return ctx; } };
}

function fakeEnv(extra) {
  const env = {
    t: 0, queue: [],
    now() { return env.t; },
    raf(fn) { env.queue.push(fn); return env.queue.length; },
    caf() { env.queue.length = 0; },
    step(ms) { env.t += ms; env.queue.splice(0).forEach((fn) => fn()); }
  };
  return Object.assign(env, extra);
}

const meanY = (dots) => dots.reduce((sum, d) => sum + d.y, 0) / dots.length;

test("fire starts at the given point, spawns the sparks and shows the canvas", () => {
  const canvas = fakeCanvas(), e = createEmbers(canvas, fakeEnv({ count: 40 }));
  assert.equal(e.fire({ x: 120, y: 300 }), true);
  assert.deepEqual(e.origin(), { x: 120, y: 300 });
  assert.equal(e.sparkCount(), 40);
  assert.equal(canvas.hidden, false);
  assert.equal(canvas.dataset.fired, "1");
  assert.equal(canvas.dataset.origin, "120,300");
});

test("without a point it starts in the middle of the screen", () => {
  const e = createEmbers(fakeCanvas(), fakeEnv());
  e.fire(null);
  assert.deepEqual(e.origin(), { x: 200, y: 400 });
});

test("the sparks sink and the canvas is cleaned up after the duration", () => {
  const canvas = fakeCanvas(), env = fakeEnv({ count: 60, random: () => 0.5 });
  const e = createEmbers(canvas, env);
  e.fire({ x: 200, y: 200 });
  env.step(600);
  const early = meanY(canvas.ctx.dots);
  env.step(1400);
  assert.ok(meanY(canvas.ctx.dots) > early + 30, "further down later");
  env.step(2300);
  assert.equal(e.isActive(), false);
  assert.equal(e.sparkCount(), 0);
  assert.equal(canvas.hidden, true);
  assert.equal(env.queue.length, 0, "no animation frame left scheduled");
});

test("reduced motion: no sparks at all", () => {
  const canvas = fakeCanvas(), e = createEmbers(canvas, fakeEnv({ reducedMotion: () => true }));
  assert.equal(e.fire({ x: 1, y: 1 }), false);
  assert.equal(canvas.hidden, true);
  assert.equal(canvas.dataset.fired, undefined);
});

test("a second fire while running is ignored; stop ends it at once and is harmless when idle", () => {
  const canvas = fakeCanvas(), env = fakeEnv();
  const e = createEmbers(canvas, env);
  e.stop();
  assert.equal(e.fire(), true);
  assert.equal(e.fire(), false);
  e.stop();
  assert.equal(e.isActive(), false);
  assert.equal(canvas.hidden, true);
  assert.equal(env.queue.length, 0);
});
