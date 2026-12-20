// Checks that the golden traces are complete. Usage: node augur/tools/reference/check-traces.mjs
import { readdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const dir = new URL('../../tests/fixtures/traces/', import.meta.url);
const files = (await readdir(dir)).filter((name) => name.endsWith('.json'));
assert.equal(files.length, 300, 'number of traces');

for (const file of files) {
  const game = JSON.parse(await readFile(new URL(file, dir), 'utf8'));
  assert.equal(game.rounds.length, game.numRounds, `${file}: rounds`);
  for (const round of game.rounds) {
    const where = `${file}, round ${round.round}`;
    assert.ok(round.hands.every((hand) => hand.length === round.round), `${where}: hands`);
    assert.equal(round.bids.length, 4, `${where}: bids`);
    assert.equal(round.tricks.length, round.round, `${where}: tricks`);
    assert.ok(round.tricks.every((t) => t.plays.length === 4 && t.winner >= 0 && t.winner < 4), `${where}: plays`);
    assert.equal(round.points.length, 4, `${where}: points`);
    if (round.round === game.numRounds) assert.equal(round.trump, null, `${where}: last round has no trump`);
  }
}
console.log(`${files.length} traces are complete`);
