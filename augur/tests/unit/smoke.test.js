import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, ROUND_OPTIONS } from "../../js/config.js";

test("round options are 3, 10 and 15 with 10 as default", () => {
  assert.deepEqual([...ROUND_OPTIONS], [3, 10, 15]);
  assert.equal(DEFAULT_SETTINGS.rounds, 10);
});
