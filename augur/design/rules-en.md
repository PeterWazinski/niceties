# Augur – Rules

English translation of [spielregeln.md](spielregeln.md), which is the binding text. Same sections and
lists in the same order; `tools/build-rules.mjs` turns both into `js/rules-text.js`.

---

## What it is about

Augur is a trick-taking game with predictions. Before each round you say how many tricks you will take.
You only score if your prediction is exactly right – no more and no less. Whoever has the most points at
the end wins.

## The cards

- 52 suit cards in four suits: spades ♠, hearts ♥, diamonds ♦, clubs ♣. Each suit has the values 2 to
  10, jack, queen, king and ace. The ace is the highest card, the 2 the lowest.
- 4 wizards (W) – they beat everything.
- 4 jesters (J) – they almost always lose.

Wizards and jesters belong to no suit; the suit sign on the card is only decoration.

## A round

1. **Deal:** In round 1 everybody gets 1 card, in round 2 two cards and so on. The dealer changes
   clockwise every round.
2. **Trump:** The top card of the remaining stack is turned up.
   - A suit card: its suit is trump.
   - A jester: this round has no trump.
   - A wizard: the dealer looks at their cards and chooses the trump suit. If you are the dealer, you
     choose it in a window.
   - The last round of the game never has a trump.
3. **Bids:** The player to the left of the dealer starts, then it goes on clockwise; the dealer bids
   last. Everybody says how many tricks they want to take (0 up to the number of cards of the round).
4. **Tricks:** Whoever bid first leads the first card. Then everybody adds a card clockwise. The winner
   of a trick leads the next one.
5. **Scoring:** When all cards are played, the points are counted.

## Following suit

- The first suit card of a trick sets the suit that has to be followed.
- If you have that suit, you must play it. If you do not, you may play a trump or any other suit.
- Wizards and jesters may **always** be played, even if you could follow.
- **Jester led:** No suit is set yet. The next suit card sets the suit for the rest of the trick. If a
  wizard comes first, the same applies as for “Wizard led”.
- **Wizard led:** The trick belongs to the wizard. Whether the others still have to follow suit depends on
  the setting (see “Variants you can set”).

## Who takes the trick?

1. The **first** wizard in the trick.
2. Without a wizard: the highest trump.
3. Without wizard and trump: the highest card of the suit that had to be followed.
4. If there are only jesters in the trick, the first jester wins.

## Scoring

- **Bid met:** 20 points plus 10 points for every trick taken. Example: 2 bid, 2 taken → 40 points.
  0 bid, 0 taken → 20 points.
- **Bid missed:** 10 points less for every trick too many or too few. Example: 2 bid, 1 taken → −10
  points. 1 bid, 4 taken → −30 points.

## End of the game

The game ends after the last round (3, 10 or 15 rounds, as set). Whoever has the most points wins. Equal
scores share the rank.

## Variants you can set

Three common house rules can be changed in the settings. Changes apply from the next game.

**Wizard led**

- *Next suit card decides* (default): If a wizard is led, the first suit card after it sets the suit the
  other players have to follow. The wizard still takes the trick.
- *Free* (original rule): After a led wizard everybody may play any card.

**Dealer rule**

- *On* (default): The dealer bids last and may not choose a number that makes all bids add up to exactly
  the number of tricks of this round. So at least one player will miss their bid. The blocked value cannot
  be chosen in the bid window.
- *Off* (original rule): Everybody may bid any number from 0 to the number of cards.

**Forehead round**

- *On* (default): In round 1 everybody has just one card. You see the cards of the three bots lying open at their
  seats, your own card is face down. The bots also see the cards of the others, but not their own. Everybody
  bids whether they take the one trick (1) or not (0). Then your card is turned over and the trick is
  played. A wizard held by another player speaks against your card; if the others show only weak cards
  and jesters, a bid of 1 is worth it.
- *Off*: Round 1 is played like every other round.

**Number of rounds**

3, 10 or 15 rounds (default 10). The last round never has a trump.

## Tips

- A bid of 0 is often the safest – with jesters and low cards in your hand.
- Watch who no longer follows which suit: those players can trump or discard.
- Wizards guarantee a trick, jesters help you to give one away for certain.
