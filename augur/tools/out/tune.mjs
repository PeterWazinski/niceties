import { LEVELS } from "../../js/bots/profiles.js";
import { parseEntry, playGame, COLUMNS } from "../eval/game.js";
const cands = {
  h0: { bid: { method: "heuristic", bias: 0, noise: 0.8 }, play: { method: "heuristic", mistakeRate: 0.22 } },
  h1: { bid: { method: "heuristic", bias: 0, noise: 0.4 }, play: { method: "heuristic", mistakeRate: 0.08 } },
  h2: { bid: { method: "heuristic", bias: 0, noise: 0.2 }, play: { method: "heuristic", mistakeRate: 0 } },
  h3: { bid: { method: "heuristic", bias: 0, noise: 0 }, play: { method: "heuristic", mistakeRate: 0 } },
  m20: { bid: { method: "heuristic", bias: 0, noise: 0.2 }, play: { method: "montecarlo", algorithm: "D", rollouts: 20, inference: "voids", endgameCards: 0, mistakeRate: 0 } },
  m3: { bid: { method: "heuristic", bias: 0, noise: 0.2 }, play: { method: "montecarlo", algorithm: "D", rollouts: 3, inference: "voids", endgameCards: 0, mistakeRate: 0 } },
  m6: { bid: { method: "heuristic", bias: 0, noise: 0.2 }, play: { method: "montecarlo", algorithm: "D", rollouts: 6, inference: "voids", endgameCards: 0, mistakeRate: 0 } },
  m10: { bid: { method: "heuristic", bias: 0, noise: 0.2 }, play: { method: "montecarlo", algorithm: "D", rollouts: 10, inference: "voids", endgameCards: 0, mistakeRate: 0 } },
  m10m: { bid: { method: "heuristic", bias: 0, noise: 0.4 }, play: { method: "montecarlo", algorithm: "D", rollouts: 10, inference: "voids", endgameCards: 0, mistakeRate: 0.05 } },
  m14: { bid: { method: "heuristic", bias: 0, noise: 0.2 }, play: { method: "montecarlo", algorithm: "D", rollouts: 14, inference: "voids", endgameCards: 0, mistakeRate: 0 } },
};
const names = process.argv[2].split(","), games = Number(process.argv[3] ?? 200);
const base = structuredClone(LEVELS.intermediate);
for (const name of names) {
  const c = cands[name];
  Object.assign(LEVELS.intermediate.bid, base.bid, c.bid);
  Object.assign(LEVELS.intermediate.play, base.play, c.play);
  const entries = ["intermediate", "beginner", "beginner", "beginner"].map(parseEntry);
  const pts = [], hits = [];
  for (let g = 0; g < games; g++) {
    const rows = playGame({ entries, rounds: 15, seed: 1 }, g);
    const iBid = COLUMNS.indexOf("bid"), iT = COLUMNS.indexOf("tricks"), iP = COLUMNS.indexOf("points"), iE = COLUMNS.indexOf("entry");
    let sum = 0, h = 0, n = 0;
    for (const r of rows) if (r[iE] === 0) { sum += r[iP]; h += r[iBid] === r[iT]; n++; }
    pts.push(sum); hits.push(h / n);
  }
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(name, "points", mean(pts).toFixed(0), "hit", mean(hits).toFixed(3));
}
