"""Checks two bot findings from PRD 4.4 against the running Python code.

Usage (Python of the Wizard venv):  python probe_bots.py [path-to-Wizard]
"""
import sys
from pathlib import Path

WIZARD = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parents[4] / "Wizard").resolve()
sys.path.insert(0, str(WIZARD))

from bots import ismcts  # noqa: E402
from engine.deck import create_deck, deal_hands, shuffle_deck  # noqa: E402
from engine.rng import SeededRNG  # noqa: E402
from engine.rules import legal_moves  # noqa: E402
from engine.state import RoundState, TrickState  # noqa: E402

SAMPLES = 2000


def state_with(kind_check, seed_from=0):
    """A round-10 position in which player 0 leads and holds a matching card."""
    seed = seed_from
    while True:
        rng = SeededRNG(seed)
        hands, rest = deal_hands(shuffle_deck(create_deck(), rng), 4, 10)
        if kind_check(hands[0]) and rest[0].is_standard():
            return RoundState(
                round_no=10, trump=rest[0].suit, trump_card=rest[0], hands=dict(enumerate(hands)),
                bids={i: 2 for i in range(4)}, tricks_won={i: 0 for i in range(4)},
                leader_idx=0, trick_state=TrickState(),
            )
        seed += 1


def probe_determinisation(name, is_kind):
    state = state_with(lambda hand: sum(map(is_kind, hand)) == 1)
    rng = SeededRNG(1)
    dealt = sum(
        is_kind(card)
        for _ in range(SAMPLES)
        for player, hand in ismcts._determinize_state(state, 0, rng).hands.items()
        if player != 0
        for card in hand
    )
    print(f"(a) bot holds one {name}: opponents received {dealt} {name}s in {SAMPLES} sampled worlds")


def depth(node):
    return 0 if not node.children else 1 + max(map(depth, node.children.values()))


def probe_tree_depth():
    state = state_with(lambda hand: True)
    legal = legal_moves(state, 0)
    root = ismcts.ISMCTSNode(state_hash="root", legal_actions=legal)
    rng = SeededRNG(1)
    for _ in range(SAMPLES):
        world = ismcts._determinize_state(state, 0, rng)
        ismcts._simulate(root, world, 0, rng, 1.414)
    print(f"(b) {SAMPLES} simulations, {len(legal)} legal cards: tree depth = {depth(root)}")


probe_determinisation("Wizard", lambda c: c.is_wizard())
probe_determinisation("Jester", lambda c: c.is_jester())
probe_tree_depth()
