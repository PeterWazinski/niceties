# Sudoku – Implementation Plan: Coach explanations and verified notes (change request)

Implements PRD 3.4.1 (three-part explanations), PRD 3.4.2 (coaching with the user's
notes), the slower shockwave of PRD 3.2 and the decisions of PRD 11 "round 9". The
working rules and the phase gate of [implementation.md](implementation.md) apply:
phases in order, every phase ends with **all** unit tests and **all** e2e tests
(four projects) green, boxes ticked only when delivered and tested, one commit per
phase (`Sudoku: explain phase E<n> – <title>`). Never commit red.

**Rollback:** git tag `sudoku-before-coach-notes` (commit d93e887, the state before
this change request).

## Starting point (code as of 2026-12-03)

- `coach.js` builds the chain (`coachChain`) and one sentence per step (`explain`);
  board marks per step are `units`, `keyCells`, `shown`, `removed`, `key`.
- `coachGrid` (`game.js`) ignores notes; the view hides them while coaching.
- `shockwave.js` runs 1.7 s with its motion constants in seconds.

## Design decisions for the implementation

- **Proof model (pure, `proof.js`):** for a digit that cannot be in a cell, the reason
  is either a blocking digit (a filled peer) or an earlier removal (chain step or
  the user's notes). Blocking digits are chosen greedily so that few explain many.
- **Pages (pure, `coach.js`):** a session is a list of pages; each page has its text and
  its board marks. The controller only keeps the page index. A language switch
  builds the pages again.
- **Notes analysis (pure, `notes.js`):** computed candidates, proven removals (the
  elimination techniques applied until none makes progress), verified removals,
  completeness, mistakes. The chain starts from computed minus verified removals.
  If that gives no placement, the chain without notes is used.

## Phase E0 – Accessibility baseline ✅ 2026-12-03

The baseline run on the tagged code (this notebook, all four projects) gave 616
green and 16 red: the axe scans, which the Coach plan lists as never run here.

- [x] Language button: the accessible name starts with the visible code
  ("EN – Language: …", WCAG 2.5.3); `sw.js` `VERSION` 16
- [x] `a11y.spec.js`: `label-content-name-mismatch` ignored on board cells only (their
  visible grid of digits is spelled out in the label)

Tests:
- [x] all unit and all e2e tests, four projects (covers the WebKit, axe and visual
  runs that were still open in implementation-coach.md)

Gate → commit `Sudoku: explain phase E0 – accessibility baseline`.

## Phase E1 – Slower shockwave ✅ 2026-12-03

- [x] `shockwave.js`: duration 3400 ms, the whole motion (flash, ring, sparks) at half
  speed; `sw.js` `VERSION` 17

Tests:
- [x] unit: still running at 3300 ms, finished after 3400 ms; the flash lasts about
  0.9 s
- [x] e2e: the burst is still visible after 2.3 s and clears by itself

Gate → commit `Sudoku: explain phase E1 – slower shockwave`.

## Phase E2 – Three-part explanations: singles ✅ 2026-12-03

- [x] `proof.js`: reasons for excluded digits, greedy choice of blocking digits
- [x] `coach.js`: pages with text and marks; Look / Why / Result for naked and hidden
  single (techniques not yet converted keep one page)
- [x] `view.js` / CSS: part name in the text, blocking digits ringed, ruled-out cells
  crossed, cell labels name both
- [x] `controller.js`: page by page, Fill only on the last page; language switch
- [x] `i18n.js`: English and German texts

Tests:
- [x] unit: exact texts in both languages for hand-made positions; on a seeded batch
  every ruled-out cell has a true reason and every blocking digit really blocks
- [x] e2e: beginner position page by page with the marks, Fill, German, offline

Gate → commit `Sudoku: explain phase E2 – three-part singles`.

## Phase E3 – Three-part explanations: the other nine techniques ✅ 2026-12-03

- [x] Pointing, Claiming
- [x] Naked and Hidden Pair / Triple
- [x] X-Wing, Swordfish
- [x] XY-Wing with the letters A, B, C on the board

Tests:
- [x] unit: exact texts per technique in both languages; batch property test over all
  chains (three pages per step, no gaps in any text, reasons true)
- [x] e2e: expert and master positions page by page; XY-Wing letters; short
  landscape and German layout; contrast of the new marks in every scheme

Gate → commit `Sudoku: explain phase E3 – all techniques in three parts`.

## Phase E4 – Verified notes ✅ 2026-12-03

- [x] `notes.js`: analysis (proven and verified removals, completeness)
- [x] `coach.js` / `game.js`: the chain starts from the verified removals; proofs name
  them; fallback without notes
- [x] `view.js` / CSS: notes stay visible while coaching; missing candidates dashed,
  "Not in your notes: …" in the text and the cell labels

Tests:
- [x] unit: proven / verified removals, completeness rule at its limits, a removal the
  techniques cannot prove is ignored, notes lacking the solution are not used;
  batch with random notes: placement always equals the solution, no removed
  candidate is a solution digit
- [x] e2e: a verified removal shortens the chain; notes visible and unchanged after
  Close; missing candidates marked

Gate → commit `Sudoku: explain phase E4 – verified notes`.

## Phase E5 – Check your notes, docs ✅ 2026-12-03

- [x] `notes.js`: mistakes (impossible digits; missing correct digit if the notes look
  complete); `game.js`: `fixNotes`
- [x] Check screen with **Fix notes** / **Skip** / Close, board marks, both languages,
  keyboard, free of cost
- [x] README, `CLAUDE.md` code map, traceability below

Tests:
- [x] unit: both kinds of mistake, partial style not reported, Fix keeps proven
  removals the user made and never removes a correct digit; texts never name the
  missing digit
- [x] e2e: Fix, Skip and Close; no help used; saved after Fix; axe scan of the check
  screen; German layout; offline

Gate → commit `Sudoku: explain phase E5 – check your notes`.

## Acceptance traceability (PRD 9, criterion 11)

| Part | Test(s) |
|---|---|
| Look / Why / Result per technique | unit coach (singles, pointing/claiming, subsets, fish, XY-Wing; batch proofs), unit i18n (German); e2e coach (Beginner/Expert/Master, XY-Wing letters) |
| Proof on the board | e2e coach (blocking ring, crosses, labels) |
| Verified notes, notes visible | unit notes; e2e coach (verified notes, missing candidates) |
| Check your notes, Fix / Skip / Close | unit notes; e2e coach (check your notes ×4); a11y (check screen) |
| Slower shockwave | unit shockwave; e2e shockwave |
| Offline | unit pwa (precache); e2e offline |

## Still to do on the real devices

- [ ] iPhone / iPad (after the next push): read the texts in portrait, the crosses and
  rings in Safari, the slower shockwave
