# Rules

<!-- Source of js/rules-text.js, built with `npm run build:rules`. Same structure as spielregeln.md. -->

## What it is about

You play against three bots. Everybody adds cards to four shared rows. A row has room for only five cards: whoever plays the
**sixth** has to take the whole row. Every wasp on it is a sting, and nobody wants stings. Whoever has the **fewest stings** at the
end wins.

## The cards

There are 104 cards with the numbers 1 to 104, each of them once. The wasps on a card are its stings:

- **1 wasp:** most of the cards
- **2 wasps:** numbers that end in 5
- **3 wasps:** round tens
- **5 wasps:** two equal digits, that is 11, 22, 33 and so on
- **7 wasps:** only the 55

```cards
3 15 20 44 55
```

Where a card can go depends on its number alone. The wasps count only when somebody has to take the row.

## A turn

Everybody gets ten cards, and four more cards open the rows. Then ten turns follow, always in the same way:

1. Everybody chooses a card, **at the same time and face down**.
2. All cards are revealed together.
3. They are placed one after the other, the **lowest first**.

## Where a card goes

The numbers in a row always go up. So your card goes to a row that ends with a lower number. If there are several, it is the one
with the **smallest difference** to your card. You cannot pick the row yourself.

```example
20 | 38 | 47 | 71
play: 39 48 70 72
20 | 38 39 | 47 48 70 | 71 72
```

The 70 goes to the third row: the 48 lies there by now, and no other row is closer.

## The sixth card

If the row already has five cards, you take all five into your **nest**. Your card starts the row again.

```example
8 9 13 16 20 | 38 | 47 | 71
play: 24
24 | 38 | 47 | 71
```

The 24 would be the sixth card of the first row. That costs 7 stings.

A row can also fill up **during the turn**:

```example
12 | 30 | 44 45 46 47 | 71
play: 50 52
12 | 30 | 52 | 71
```

The 50 is placed first and is the fifth card. Whoever played the 52 has to take the row: 12 stings.

## Too low

If your card is lower than the last cards of all four rows, it fits nowhere. Then you **choose a row**, take its cards and start it
again with your card. The row with the fewest stings is usually the best.

```example
20 | 38 | 47 | 71
play: 6 9, row 2
20 | 6 9 | 47 | 71
```

Here the second row is chosen for the 6, which costs one sting. After that the 9 fits behind the 6.

## Score and end

After ten turns a round is over. The stings in your nest are added to your total, and new cards are dealt. Cards that are still in
the rows count for nobody.

If somebody has **66 stings or more** after a round, the game ends. Whoever has the fewest wins; if there is a tie, several players
win.

## On the screen

- **Play a card:** tap it once. You cannot take it back.
- **Numbers 1 to 4:** the order in which the cards are placed.
- **Nest and total:** the nest holds the stings of the running round, the total those of the rounds before.
- **Yellow row:** it is full, and the next card takes it.
- **Sting counter:** if you like, a comb beside every row shows what it costs in stings. You turn it on in the settings.
- **Too slow?** A tap on the rows skips the rest of the turn. Your cards are locked until then.
- **All rounds:** a tap on the round display at the top shows the whole score.

## Three tips

- A card just above the last card of a row is mostly safe, as long as the row has room.
- A large gap is risky: other cards can get in between and fill the row.
- A very low card can pay off when there is a row with only one sting.
