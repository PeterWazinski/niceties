// Connects model and view: taps, long presses, keyboard, hint animation, Coach,
// dialogs, new games (pool + worker), settings and the saved game.
import { createView } from "./view.js";
import {
  newGame, select, enterDigit, toggleNote, clearCell, hint, hasWrong, isWrong,
  coachSteps, coachAvailable, clearWrongForCoach, coachFallback, coachFill, notesReport, fixNotes
} from "./game.js";
import { coachPages, checkPage } from "./coach.js";
import { t, detectLang } from "./i18n.js";
import { createQuoteDeck } from "./quotes.js";
import { createRng } from "./rng.js";
import { createGeneratorClient } from "./generator-client.js";
import { createPool } from "./pool.js";
import { createConfetti } from "./confetti.js";
import { createShockwave } from "./shockwave.js";
import { createEmbers } from "./embers.js";
import { loadSettings, saveScheme, saveLevel, loadLang, saveLang } from "./settings.js";
import { loadGame, saveGame, clearGame } from "./store.js";
import { safeGet, safeSet } from "./storage.js";
import { LEVELS, MAX_MISTAKES, HINT_ANIM_REDUCED_MS, HINT_ANIM_MS, LOSS_SHAKE_MS, LOSS_HOLO_MS, LOSS_DIM_MS, LOSS_REDUCED_MS, TIP_KEY } from "./config.js";

const safeStorage = { getItem: safeGet, setItem: safeSet };

// Something to lose? An untouched board (or a finished game) needs no confirmation.
// texts: see i18n.js (keys "notice.blocked", "notice.clear", "say.*", "coach.*")

const hasProgress = (s) => !s.solved && (s.mistakes > 0 || s.entries.some(Boolean) || s.notes.some(Boolean));

export function startApp(root) {
  const params = new URLSearchParams(location.search);
  // ?seed=N is a test hook: puzzles are generated from N, N+1, ... (no pool), so games are reproducible.
  const deterministic = params.has("seed");
  let seedCounter = deterministic ? Number(params.get("seed")) || 1 : 0;
  // Star Wars quotes for the popups (PRD 3.9): a shuffled deck per list, seeded like the
  // puzzles (?seed gives reproducible quotes in tests)
  const quotes = createQuoteDeck(createRng(deterministic ? seedCounter * 7919 + 17 : Math.floor(Math.random() * 4294967296)));
  let shownDialog = null, shownQuote = null;
  const settings = loadSettings();
  const paramLevel = LEVELS.includes(params.get("level")) ? params.get("level") : null;
  const reducedMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const client = createGeneratorClient();
  const pool = createPool({
    storage: safeStorage,
    generate: (level) => client.generate(level, { options: { symmetry: "random" } })
  });

  let state = null;
  let celebrated = false;  // confetti already fired for this solved game
  let animating = false;   // a hint animation is running
  let lastMistakes = 0;    // mistake count after the previous input (a rise means a new mistake)
  let loading = false;     // a new puzzle is being prepared
  let mistakeShown = 0;    // number of the mistake whose popup is open, else 0
  let losing = false;      // the losing effect is running
  let pending = null;      // { run, cancel }: New Game waiting for the "abandon?" answer
  let tipShown = safeGet(TIP_KEY) === "1";
  // language of every text (PRD 3.8): saved choice, else the device language
  const device = typeof navigator !== "undefined" ? (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]) : [];
  let lang = loadLang(detectLang(device));
  const tr = (key, values) => t(lang, key, values);
  const where = (cell) => tr("cell.pos", { r: Math.floor(cell / 9) + 1, c: (cell % 9) + 1 });
  // Coach session (PRD 3.4.1) while the panel is open: { chain, pages, placement, index },
  // or first { errors, pages, index } for the check of the notes (PRD 3.4.2).
  // Not saved: a reload closes it.
  let coach = null;
  const blocked = () => !state || animating || loading || mistakeShown > 0 || losing || coach !== null;

  const view = createView(root, {
    onCell: (i) => { if (!blocked() && !pending) { select(state, i); sync(); } },
    onDigit: (d) => act(() => say(enterDigit(state, state.selected, d))),
    onNote: (d) => act(() => {
      const r = toggleNote(state, state.selected, d);
      if (r === "on" && !tipShown) { tipShown = true; safeSet(TIP_KEY, "1"); }
      say(r === "on" ? "note" : r === "off" ? "noteOff" : r);
    }),
    onHint: () => doHint(),
    onCoach: () => openCoach(),
    onCoachNext: () => coachNext(),
    onCoachClose: () => closeCoach(),
    onCoachSkip: () => { if (coach && coach.errors) explainMove(); },
    onNewGame: () => { closeCoach(false); requestNewGame(state && state.level); },
    onDialogNew: () => {
      if (pending) { const p = pending; pending = null; p.run(); }
      else if (mistakeShown) removeMistake();
      else startNewGame(state.level);
    },
    onDialogCancel: () => cancelPending(),
    onScheme: (id) => { view.setScheme(id); saveScheme(id); scheme = id; },
    onLevel: (level) => { closeCoach(false); requestNewGame(level); },
    onLang: () => toggleLang()
  });
  view.setLanguage(lang);

  const confetti = createConfetti(view.el.confetti, { reducedMotion });
  // Star Wars celebrates with a shockwave, every other scheme with confetti (PRD 3.6)
  const shockwave = createShockwave(view.el.shockwave, { reducedMotion });
  // a lost game in Star Wars: dying sparks and a failing hologram (PRD 3.4)
  const embers = createEmbers(view.el.embers, { reducedMotion });
  let scheme = settings.scheme;
  const celebrate = () => (scheme === "starwars" ? shockwave.fire(view.cellCenter(state.selected)) : confetti.fire());

  function sync() {
    view.render(state);
    // a wrong digit stops the game: tell the player how to go on (how to clear it, or why other cells do not react)
    const stopped = hasWrong(state) && !state.lost && !state.solved && !mistakeShown;
    view.setNotice(!stopped ? null : tr(isWrong(state, state.selected) ? "notice.clear" : "notice.blocked"));
    // confetti or shockwave when the game has just been solved (not for a restored game: solved games are never saved)
    if (state.solved && !celebrated) { celebrated = true; celebrate(); }
    if (!state.solved) celebrated = false;
    view.setTipVisible(!tipShown && !coach);
    const kind = pending ? "confirm" : state.solved ? "solved" : mistakeShown ? "mistake" : state.lost && !losing ? "lost" : null;
    // a quote is drawn once, when a dialog opens (mistake 1 encouraging, mistake 2 a warning)
    const dialogId = kind === "mistake" ? "mistake" + mistakeShown : kind;
    if (dialogId !== shownDialog) {
      const list = { mistake1: "mistake1", mistake2: "mistake2", lost: "lost", solved: "won" }[dialogId];
      shownQuote = list ? { list, index: quotes.draw(list) } : null;
      shownDialog = dialogId;
    }
    view.showDialog(kind, mistakeShown, shownQuote);
    if (state.solved) clearGame(); else saveGame(state);
  }

  // Screen reader feedback for what just happened.
  function say(result) {
    const key = {
      correct: "say.correct", wrong: "say.wrong", gameOver: "say.gameOver", solved: "say.solved",
      note: "say.note", noteOff: "say.noteOff", cleared: "say.cleared", blocked: "notice.blocked"
    }[result];
    if (key) view.announce(tr(key, { n: state.mistakes, max: MAX_MISTAKES }));
  }

  // Runs an input action unless the game is busy.
  function act(fn) {
    if (blocked() || pending) return;
    fn();
    if (state.lost && !losing) { losing = true; view.setBusy(true); lose(); sync(); return; } // lose() first: it holds back the grey
    if (!state.lost && state.wrongOrder.length && !mistakeShown && state.mistakes > lastMistakes) mistakeShown = state.mistakes;
    lastMistakes = state.mistakes;
    sync();
  }

  // Third mistake: shake, fade to grey, then the "lost" popup. Star Wars adds sparks from
  // the wrong cell and lets the hologram fail before the fade.
  function lose() {
    const reduced = reducedMotion();
    const holo = !reduced && scheme === "starwars";
    if (holo) embers.fire(view.cellCenter(state.selected));
    const times = { shake: reduced ? 0 : LOSS_SHAKE_MS, holo: holo ? LOSS_HOLO_MS : 0, dim: reduced ? LOSS_REDUCED_MS : LOSS_DIM_MS };
    view.playLoss(times, () => {
      losing = false;
      view.setBusy(false);
      sync();
    });
  }

  // After "OK" in the mistake popup the wrong digit fades out slowly.
  function removeMistake() {
    mistakeShown = 0;
    const cell = state.wrongOrder[state.wrongOrder.length - 1];
    const digit = state.entries[cell];
    if (clearCell(state, cell) !== "cleared") { sync(); return; }
    fadeOut(cell, digit);
  }

  function fadeOut(cell, digit) {
    const ms = reducedMotion() ? HINT_ANIM_REDUCED_MS : HINT_ANIM_MS;
    animating = true;
    view.setBusy(true);
    sync();
    view.animateClear(cell, digit, ms);
    setTimeout(() => { animating = false; view.setBusy(false); }, ms);
  }

  function doHint() {
    if (blocked() || pending) return;
    const r = hint(state);
    if (r.kind === "ignored") { sync(); return; }
    const ms = reducedMotion() ? HINT_ANIM_REDUCED_MS : HINT_ANIM_MS;
    animating = true;
    view.setBusy(true);
    sync();
    view.announce(tr(r.kind === "cleared" ? "say.hintCleared" : "say.hint", { d: r.digit, where: where(r.cell) }));
    if (r.kind === "cleared") view.animateClear(r.cell, r.digit, ms);
    else view.animateReveal(r.cell, ms);
    setTimeout(() => { animating = false; view.setBusy(false); }, ms);
  }

  // ---- Language (PRD 3.8) -----------------------------------------------------------

  // One tap toggles English <-> German, live: texts, dialog, an open Coach panel.
  function toggleLang() {
    lang = lang === "de" ? "en" : "de";
    saveLang(lang);
    view.setLanguage(lang);
    if (coach) {
      // the session's pages again in the new language; cell names start long again
      coach.pages = coach.errors ? [checkPage(coach.errors, { lang, notes: state.notes })] : coachPages(coach.chain, { lang, notes: state.notes });
      sync();
      showCoachPage(false);
    } else sync();
    view.announce(tr("lang.name"));
  }

  // ---- Coach (PRD 3.4.1) ----------------------------------------------------------

  function openCoach() {
    if (blocked() || pending) return;
    if (!coachAvailable(state)) { sync(); return; }
    // a wrong digit kept over a reload is cleared first, for free (it fades out)
    const wrongDigits = new Map(state.wrongOrder.map((c) => [c, state.entries[c]]));
    const cleared = clearWrongForCoach(state);
    if (cleared.length) {
      const cell = cleared[cleared.length - 1];
      const ms = reducedMotion() ? HINT_ANIM_REDUCED_MS : HINT_ANIM_MS;
      animating = true;
      view.setBusy(true);
      sync();
      view.announce(tr("say.coachCleared", { where: where(cell) }));
      view.animateClear(cell, wrongDigits.get(cell), ms);
      setTimeout(() => { animating = false; view.setBusy(false); startCoach(); }, ms);
      return;
    }
    startCoach();
  }

  // mistakes in the notes are pointed out first, then the move is explained
  function startCoach() {
    const { errors } = notesReport(state);
    if (!errors.length) { explainMove(); return; }
    coach = { errors, pages: [checkPage(errors, { lang, notes: state.notes })], index: 0 };
    sync();
    showCoachPage();
  }

  function explainMove() {
    const chain = coachSteps(state);
    // without a chain (not expected: every generated puzzle is solvable with the
    // catalogue) the one page says so and Fill takes the first empty cell
    const placement = chain.placement || coachFallback(state);
    if (!placement) { coach = null; view.showCoach(null); sync(); return; }
    coach = { chain, pages: coachPages(chain, { lang, notes: state.notes }), placement, index: 0 };
    sync();
    showCoachPage();
  }

  // focus: move the focus to Next/Fill and announce the page (not after a language switch)
  function showCoachPage(focus = true) {
    const page = coach.pages[coach.index];
    view.showCoach(page);
    if (!focus) return;
    view.focusCoachNext();
    const said = [
      page.counter && `${page.counter}.`,
      page.level ? `${page.title}, ${page.level}.` : page.kind === "check" && `${page.title}.`,
      page.note,
      page.partName ? `${page.partName}: ${page.text}` : page.text,
      `${tr(page.button)}.`
    ];
    view.announce(said.filter(Boolean).join(" "));
  }

  function coachNext() {
    if (!coach) return;
    if (coach.errors) { fixNotes(state, coach.errors); explainMove(); return; } // "Fix notes"
    if (coach.index < coach.pages.length - 1) { coach.index++; showCoachPage(); return; }
    const { placement } = coach;
    coach = null;
    view.showCoach(null);
    const r = coachFill(state, placement);
    if (r.kind !== "filled") { sync(); return; }
    const ms = reducedMotion() ? HINT_ANIM_REDUCED_MS : HINT_ANIM_MS;
    animating = true;
    view.setBusy(true);
    sync();
    view.announce(tr("say.coach", { d: r.digit, where: where(r.cell) }));
    view.animateReveal(r.cell, ms);
    setTimeout(() => { animating = false; view.setBusy(false); }, ms);
  }

  // Close without filling: free, nothing on the board changes.
  function closeCoach(focus = true) {
    if (!coach) return;
    coach = null;
    view.showCoach(null);
    sync();
    if (focus) view.focusCoachButton();
  }

  // New game at `level`, asking first if the current game has progress.
  function requestNewGame(level) {
    if (blocked() || pending) return;
    if (state && hasProgress(state)) {
      pending = { run: () => startNewGame(level), cancel: () => {} };
      sync();
    } else {
      startNewGame(level);
    }
  }

  function cancelPending() {
    if (!pending) return;
    pending.cancel();
    pending = null;
    sync(); // also puts the level dropdown back
  }

  async function nextPuzzle(level) {
    if (deterministic) return client.generate(level, { seed: seedCounter++ });
    return pool.take(level);
  }

  async function startNewGame(level) {
    if (loading) return;
    loading = true;
    confetti.stop();
    shockwave.stop();
    embers.stop();
    saveLevel(level);
    // Show the "Preparing" note only if it takes a moment.
    const spinner = setTimeout(() => view.setPreparing(true), 150);
    try {
      state = newGame(await nextPuzzle(level));
      lastMistakes = 0;
    } finally {
      clearTimeout(spinner);
      view.setPreparing(false);
      loading = false;
    }
    sync();
    root.dataset.ready = "true";
    refillPool(level);
  }

  // Keeps one puzzle per level ready, current level first, without blocking the UI.
  function refillPool(level) {
    if (deterministic) return;
    const order = [level, ...LEVELS.filter((l) => l !== level)];
    setTimeout(() => { pool.refill(order).catch(() => {}); }, 300);
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && pending) { cancelPending(); return; }
    if (coach) {
      if (e.key === "Escape") { e.preventDefault(); closeCoach(); return; }
      // Enter on a focused button clicks it already; elsewhere it means Next / Fill
      if (e.key === "Enter" && !(e.target && e.target.tagName === "BUTTON")) { e.preventDefault(); coachNext(); }
      return;
    }
    if (blocked() || pending || e.ctrlKey || e.metaKey || e.altKey || state.lost || state.solved) return;
    // typing in a dropdown (type-ahead, arrow keys) must not play the game
    if (e.target && e.target.tagName === "SELECT") return;
    const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (m) {
      e.preventDefault();
      const d = Number(m[1]);
      act(() => {
        if (e.shiftKey) { const r = toggleNote(state, state.selected, d); say(r === "on" ? "note" : r === "off" ? "noteOff" : r); }
        else say(enterDigit(state, state.selected, d));
      });
      return;
    }
    if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); act(() => say(clearCell(state, state.selected))); return; }
    if (e.key === "h" || e.key === "H") { e.preventDefault(); doHint(); return; }
    if (e.key === "c" || e.key === "C") { e.preventDefault(); openCoach(); return; }
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
    if (move) {
      e.preventDefault();
      const cur = state.selected;
      if (cur < 0) { select(state, 40); sync(); view.focusCell(40); return; }
      const next = cur + move;
      if (next < 0 || next > 80 || (Math.abs(move) === 1 && Math.floor(next / 9) !== Math.floor(cur / 9))) return;
      select(state, next);
      sync();
      view.focusCell(next);
    }
  });

  // Start: colour scheme, then the saved game or a new one.
  view.setScheme(settings.scheme);
  const saved = loadGame();
  if (saved) {
    state = saved;
    lastMistakes = state.mistakes;
    sync();
    root.dataset.ready = "true";
    refillPool(state.level);
  } else {
    startNewGame(paramLevel || settings.level);
  }
  return { view, getState: () => state };
}
