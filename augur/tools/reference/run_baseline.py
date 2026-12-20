"""Bot baseline of the Python app: the round-robin of scripts/evaluate_bots.py, run in parallel.

Usage (Python of the Wizard venv):  python run_baseline.py [path-to-Wizard]

Same matchups, seeds and fast mode (10 ms per move) as
`evaluate_bots.py --round-robin --games 100 --rounds 15`, one process per matchup.
Writes design/reference/python-bot-baseline.md.
"""
import contextlib
import io
import os
import platform
import statistics
import subprocess
import sys
import time
from itertools import combinations_with_replacement
from multiprocessing import Pool
from pathlib import Path

HERE = Path(__file__).resolve()
WIZARD = Path(os.environ.get("WIZARD_DIR") or (sys.argv[1] if len(sys.argv) > 1 and __name__ == "__main__"
              else HERE.parents[4] / "Wizard")).resolve()
os.environ["WIZARD_DIR"] = str(WIZARD)  # inherited by the worker processes
sys.path.insert(0, str(WIZARD))

from bots.profiles import ALL_PROFILES  # noqa: E402
from tests.core import test_bot_performance as tournament  # noqa: E402

GAMES, ROUNDS, WORKERS = 100, 15, 6
BIDS = {}  # profile name -> [sum of bids, number of bids], per worker process
_bid = tournament.heuristic_bid


def counting_bid(hand, trump, position, num_players, profile, *args, **kwargs):
    value = _bid(hand, trump, position, num_players, profile, *args, **kwargs)
    total = BIDS.setdefault(profile.name, [0, 0])
    total[0] += value
    total[1] += 1
    return value


tournament.heuristic_bid = counting_bid


def run_matchup(matchup):
    profiles = [ALL_PROFILES[name] for name in matchup]
    BIDS.clear()
    with contextlib.redirect_stdout(io.StringIO()):
        metrics = tournament.run_tournament(profiles, GAMES, num_rounds=ROUNDS)
    names = {n: ALL_PROFILES[n].name for n in matchup}
    return matchup, {n: (metrics[full], BIDS[full][0] / BIDS[full][1]) for n, full in names.items()}


def main():
    matchups = list(combinations_with_replacement(ALL_PROFILES, 4))
    overall = {name: {"win": [], "score": [], "place": [], "std": [], "bid": []} for name in ALL_PROFILES}
    start = time.time()
    with Pool(WORKERS) as pool:
        for done, (matchup, metrics) in enumerate(pool.imap_unordered(run_matchup, matchups), 1):
            for name, (m, bid) in metrics.items():
                overall[name]["bid"].append(bid)
                overall[name]["win"].append(m.win_rate)
                overall[name]["score"].append(m.avg_score)
                overall[name]["place"].append(m.avg_placement)
                overall[name]["std"].append(m.score_std)
            print(f"{done}/{len(matchups)} {matchup} {time.time() - start:.0f}s", flush=True)

    commit = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=WIZARD,
                            capture_output=True, text=True).stdout.strip()
    mean = statistics.mean
    rows = sorted(overall.items(), key=lambda item: -mean(item[1]["score"]))
    lines = [
        "# Bot-Vergleichswerte der Python-App",
        "",
        "Erzeugt mit [run_baseline.py](../../tools/reference/run_baseline.py) (parallele Fassung von",
        f"`evaluate_bots.py --round-robin --games {GAMES} --rounds {ROUNDS}`), Wizard `{commit}`.",
        "",
        f"- Rechner: {platform.processor()}, {os.cpu_count()} Kerne, {WORKERS} Prozesse, Python {platform.python_version()}",
        "- Zeitbudget: Schnellmodus, 10 ms und höchstens 100 Rollouts je Zug; die Ergebnisse hängen vom Rechner ab.",
        f"- Umfang: {len(matchups)} Besetzungen, {len(matchups) * GAMES} Spiele, Laufzeit {(time.time() - start) / 3600:.1f} h.",
        "",
        "| Profil | Siegquote | Ø Punkte | Ø Streuung | Ø Platz | Ø Ansage je Runde |",
        "|---|---|---|---|---|---|",
        *[f"| {name} | {mean(d['win']):.1f} % | {mean(d['score']):.1f} | {mean(d['std']):.1f} | {mean(d['place']):.2f} | {mean(d['bid']):.2f} |"
          for name, d in rows],
        "",
        "Werte sind Mittel über alle Besetzungen, in denen das Profil vorkommt. Einschränkungen dieses Werkzeugs:",
        "",
        "- Kommt ein Profil in einer Besetzung mehrfach vor, teilen sich die Plätze eine Statistik.",
        "- Es spielt ohne die Geberregel und ohne „letzte Runde ohne Trumpf“ (bei 15 Runden sind alle Karten",
        "  ausgeteilt, daher ohne Trumpf).",
        "- Die Suche läuft erst ab Runde 3.",
        "",
    ]
    out = HERE.parents[2] / "design" / "reference" / "python-bot-baseline.md"
    out.write_text("\n".join(lines), encoding="utf-8", newline="\n")
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
