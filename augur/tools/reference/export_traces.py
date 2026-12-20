"""Exports games of the Python app as golden traces for Augur's rule tests.

Usage (Python of the Wizard venv):  python export_traces.py [path-to-Wizard]

Uses the app's own round, bot, trick and scoring code. Four bots; the search is limited by
rollouts instead of time and every random source is seeded, so a rerun gives the same files.
"""
import json
import random
import sys
from dataclasses import replace
from pathlib import Path

HERE = Path(__file__).resolve()
WIZARD = Path(sys.argv[1] if len(sys.argv) > 1 else HERE.parents[4] / "Wizard").resolve()
OUT = HERE.parents[2] / "tests" / "fixtures" / "traces"
sys.path.insert(0, str(WIZARD))

from api.events import EventBus  # noqa: E402
from arcade_ui.bot_player import BotPlayer  # noqa: E402
from arcade_ui.round_manager import RoundManager  # noqa: E402
from bots.profiles import ALL_PROFILES  # noqa: E402
from engine.rng import SeededRNG  # noqa: E402
from engine.rules import resolve_trick  # noqa: E402
from engine.state import GameState, TrickState  # noqa: E402

GAMES = 300
ROUND_OPTIONS = (3, 10, 15)


def card(c):
    if c.is_standard():
        return {"suit": c.suit.name.lower(), "rank": c.rank}
    return c.kind.value  # "wizard" or "jester"


def play_game(seed):
    random.seed(seed)  # the bidding heuristic uses the global generator
    rng = SeededRNG(seed)
    events = EventBus()
    rounds = RoundManager(events, rng)
    bots = BotPlayer(events, rng)
    seats = random.sample(list(ALL_PROFILES), 4)
    for player, name in enumerate(seats):
        profile = replace(ALL_PROFILES[name], ismcts_budget_ms=60_000, ismcts_max_rollouts=5)
        bots.set_bot_profile(player, profile)

    num_rounds = ROUND_OPTIONS[seed % len(ROUND_OPTIONS)]
    game = GameState(num_players=4, player_names=seats, dealer_idx=rng.randint(0, 3),
                     scores={i: 0 for i in range(4)}, round_no=1, round_state=None, seed=seed)
    trace = {"seed": seed, "numRounds": num_rounds, "profiles": seats, "rounds": []}

    for _ in range(num_rounds):
        dealer = game.dealer_idx
        rounds.start_round(game, num_rounds)
        state = game.round_state
        entry = {
            "round": state.round_no,
            "dealer": dealer,
            "hands": [[card(c) for c in state.hands[p]] for p in range(4)],
            "trumpCard": card(state.trump_card) if state.trump_card else None,
            "trump": state.trump.name.lower() if state.trump else None,
            "bids": [],
            "tricks": [],
        }
        for offset in range(4):
            player = (state.leader_idx + offset) % 4
            bots.make_bid(game, player)
            entry["bids"].append({"player": player, "bid": state.bids[player]})

        for _ in range(state.round_no):
            state.trick_state = TrickState()
            for offset in range(4):
                bots.play_card(game, (state.leader_idx + offset) % 4)
            winner = resolve_trick(state.trick_state, state.trump, 4)[0]
            entry["tricks"].append({
                "leader": state.leader_idx,
                "plays": [{"player": p, "card": card(c)} for p, c in state.trick_state.plays],
                "winner": winner,
            })
            state.tricks_won[winner] += 1
            state.completed_tricks.append(state.trick_state)
            state.leader_idx = winner

        rounds.complete_round(game)
        entry["points"] = [rounds.last_round_deltas[p] for p in range(4)]
        entry["totals"] = [game.scores[p] for p in range(4)]
        trace["rounds"].append(entry)
    return trace


OUT.mkdir(parents=True, exist_ok=True)
for seed in range(GAMES):
    text = json.dumps(play_game(seed), separators=(",", ":"))
    (OUT / f"game-{seed:03d}.json").write_text(text + "\n", encoding="utf-8", newline="\n")
    if seed % 25 == 0:
        print(f"game {seed} of {GAMES}", flush=True)
print(f"wrote {GAMES} traces to {OUT}")
