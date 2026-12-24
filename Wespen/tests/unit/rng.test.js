import test from "node:test";
import assert from "node:assert/strict";
import { createRng } from "../../js/rng.js";

test("the same seed gives the same numbers, getState continues the sequence", () => {
  const a = createRng(42);
  const b = createRng(42);
  const first = [a.next(), a.next(), a.next()];
  assert.deepEqual(first, [b.next(), b.next(), b.next()]);
  const c = createRng(a.getState());
  assert.equal(c.next(), a.next());
});

test("int stays in range and shuffle keeps all elements", () => {
  const rng = createRng(1);
  for (let i = 0; i < 1000; i++) {
    const value = rng.int(6);
    assert.ok(value >= 0 && value < 6 && Number.isInteger(value));
  }
  assert.deepEqual(rng.shuffle([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5]);
});
