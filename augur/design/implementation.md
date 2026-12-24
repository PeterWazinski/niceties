# Augur – Implementationsplan

Setzt [augur-prd.md](augur-prd.md) um. Abschnittsnummern wie „PRD 3.4“ beziehen sich darauf. Stand:
2026-12-19, vor Beginn der Umsetzung. Gearbeitet wird ab jetzt auf dem Windows-Laptop in VS Code.

## Arbeitsregeln

Es gelten die Regeln aus [../../CLAUDE.md](../../CLAUDE.md); hier die Kurzfassung mit den Besonderheiten
von Augur:

1. **Phasen in Reihenfolge.** Jede Phase endet mit grünem Testlauf und Commit.
2. **Phasen-Gate (jede Phase):**
   - [ ] `npm test` (Unit, `node --test`): **alle** Tests grün.
   - [ ] `npm run typecheck` (`tsc --noEmit`, `checkJs` + `strict`): keine Fehler.
   - [ ] `npm run test:e2e` (Playwright, alle Projekte): **alle** Tests grün.
   - [ ] Keine übersprungenen, `.only`- oder in Quarantäne gestellten Tests; `retries: 0`. Ein wackeliger
     Test wird repariert, nicht wiederholt.
   - [ ] Die Tests der Phase decken jeden Arbeitspunkt der Phase ab; frühere Tests laufen weiter.
   - [ ] **Diese Datei aktualisieren:** jedes gelieferte und getestete Kästchen abhaken; Nicht-Geliefertes
     bleibt offen mit Begründung oder wandert in eine spätere Phase.
   - [ ] **Commit** aller Dateien der Phase (`git add -A` in `augur/`, danach `git status` sauber),
     Nachricht `Augur: Phase N – <Titel>`. Author und Committer: Peter Wazinski
     <p.wazinski@gmx.de>; keine `Co-Authored-By`- oder Claude-Zeilen (siehe [../CLAUDE.md](../CLAUDE.md)).
   - Erst wenn das Gate grün ist, beginnt die nächste Phase. Nie rot committen.
3. **Technik** (PRD 7): HTML, CSS, ES-Module, JSDoc-Typen; kein Framework, kein Build-Schritt.
   Dev-Abhängigkeiten: `@playwright/test`, `@axe-core/playwright` (wie Sudoku) und `typescript` (nur für
   die Typprüfung, Begründung: Entscheidung „ES-Module + JSDoc + checkJs“).
4. **Reine Logik zuerst, DOM später:** alles in `js/` außer `view.js`, `controller.js`, `dialogs.js`,
   `settings.js`, `storage.js`, `main.js` und dem Worker-Client läuft unter Node ohne DOM.
5. **Determinismus:** alle Zufallszahlen über `rng.js` mit Seed; E2E-Tests öffnen die Seite mit `?seed=`.
6. **Sprache:** Code, Bezeichner und Commit-Nachrichten englisch; Dokumente dieses Projekts deutsch
   (Entscheidung F10). Kein sichtbarer Text im Code, nur Schlüssel aus `i18n.js`.

## Testumgebung (in Phase 1 aufgebaut, von allen genutzt)

- `package.json`-Skripte: `test` → `node --test "tests/unit/*.test.js"`, `typecheck` →
  `tsc --noEmit -p jsconfig.json`, `test:e2e` → `playwright test`, `test:all` → alle drei,
  `bot-eval` → `node tools/bot-eval.mjs`.
- `playwright.config.js` nach dem Muster von Sudoku (`retries: 0`, `workers: 2`, statischer Server
  `tests/e2e/server.js` auf eigenem Port, z. B. 4175), Projekte:
  - `iphone` (iPhone 13, WebKit) – nur Laden, Drehhinweis, keine Layoutprüfung (iPhone ist Release 2)
  - `ipad-portrait` (iPad gen 7, WebKit) – bis Phase 12 nur Laden und Drehhinweis; spielbar ab Phase 13
  - `ipad-landscape` (iPad gen 7 landscape, WebKit) – **Hauptziel**
  - `desktop` (Desktop Chrome, 1280 × 800)
  - `desktop-fullhd` (Chromium, 1920 × 1080) – **Hauptziel**
  - Layout- und Screenshot-Tests laufen nur in `ipad-landscape`, `desktop` und `desktop-fullhd`. Weil
    übersprungene Tests im Repo nicht erlaubt sind, geschieht das nicht mit `test.skip`, sondern über
    eigene Spec-Dateien und `testMatch`/`testIgnore` je Projekt.
- `tests/e2e/helpers.js`: Spiel mit festem Seed öffnen, Bot-Tempo auf „sofort“ (Testhaken), Karte
  spielen, Ansage abgeben, auf Zustand warten.
- `tests/fixtures/traces/`: Spielverläufe aus der Python-App (Phase 0) für die Regeltests.

---

## Phase 0 – Referenz aus der Python-App erfassen

Ziel: Vorlagen und Vergleichswerte aus der bestehenden App als Dateien im Repo, bevor Augur-Code
entsteht. Die Python-App läuft dafür lokal auf dem Laptop.

- [x] Wizard-Repo neben `niceties` klonen (`PeterWazinski/Wizard`, Commit `3f34050` oder neuer), venv,
  `pip install -r requirements.txt`; Web-App mit `python -m web_app.main` starten
  (<http://localhost:8080>), Desktop-Version mit `python main_arcade.py` prüfen
  (Erledigt 2026-12-20; Desktop-Version: Start und Darstellung geprüft, keine Partie gespielt)
- [x] Playwright-Skript `augur/tools/reference/capture-wizard.mjs` (kein Teil der Augur-Tests): öffnet die
  lokale Web-App bei 1180 × 820 und 1920 × 1080 und speichert nach `augur/design/reference/`:
  Spieltisch, Ansagedialog (auch letzter Bieter mit gesperrtem Wert), laufender Stich, Rundenende,
  Spielende, Einstellungen, Regeln, Stichübersicht, „Spiel läuft – fortsetzen?“; jeweils in den drei
  Farbthemen und in beiden Sprachen, soweit sinnvoll. Ablage in `reference/web/`; „fortsetzen?“ fehlt, weil die
  alte App den Dialog nie anzeigt (siehe `reference/web/README.md`)
- [x] Bot-Befunde aus PRD 4.4 am laufenden Code prüfen (kleines Python-Skript
  `augur/tools/reference/probe_bots.py`): (a) erhalten Gegner in der Determinisierung noch Zauberer/Narren,
  wenn der Bot einen hält; (b) wächst der Suchbaum über eine Ebene hinaus. Ergebnis in PRD 4.4 vermerken
- [x] Exporter `augur/tools/reference/export_traces.py`: 300 Spiele mit festen Seeds, 4 Bots, je Partie
  JSON mit Geber, Deal, Trumpfkarte und gewähltem Trumpf, Ansagen, gespielten Karten in Reihenfolge,
  Stichgewinnern, Punkten → `augur/tests/fixtures/traces/`. Karten in einem neutralen Format
  (`{suit, rank}` bzw. `wizard`/`jester`), damit Augur sie ohne Python liest
- [x] Bot-Vergleichswerte: Import in `docs/bot_eval.ipynb` korrigieren (`tests.core.test_bot_performance`
  statt `tests.test_bot_performance`), `scripts/evaluate_bots.py --round-robin --games 100 --rounds 15`
  laufen lassen; Ergebnis (Siegquote, Durchschnittspunkte, Ansagen je Profil, Rechner, Zeitbudget) in
  `augur/design/reference/python-bot-baseline.md`. Die Änderungen am Wizard-Repo werden dort committet,
  nicht in `niceties`
  (2026-12-20: 12 600 Spiele in 2,3 h mit `tools/reference/run_baseline.py`; Import im Wizard-Repo korrigiert,
  Commit `181a341`)

Tests:
- [x] Die Trace-Dateien sind gültiges JSON und vollständig (ein kleines Prüfskript, Teil von Phase 2 als
  Unit-Test) – vorab `tools/reference/check-traces.mjs`
- [x] Kein Augur-Test nötig; Gate dieser Phase: Dateien vorhanden, Skripte dokumentiert

Commit → `Augur: Phase 0 – Referenz aus der Python-App`.

## Phase 1 – Gerüst und Testumgebung

Ziel: ein leeres, lauffähiges Projekt mit funktionierender Testkette.

- [x] Ordnerstruktur nach PRD 7, `.gitignore` (`node_modules`, `test-results`, `playwright-report`,
  `.ipynb_checkpoints`, `__pycache__`, `*.csv` unter `tools/out/`)
- [x] `package.json` (Name `augur`, Skripte siehe oben, Versionen wie Sudoku), `npm install`,
  `npx playwright install`
- [x] `jsconfig.json` (`checkJs`, `strict`, `module: esnext`, `target: es2022`, `lib: dom, es2022,
  webworker`), `js/types.d.ts` mit ersten Typen (`Card`, `Suit`, `Settings`)
- [x] `playwright.config.js` mit den fünf Projekten, `tests/e2e/server.js` (auch unter
  `/niceties/augur/` erreichbar, wie bei Sudoku)
- [x] `index.html` (Viewport mit `viewport-fit=cover`, Titel „Augur“, leeres `<main id="app">`),
  `css/base.css`, `css/themes.css`, `js/main.js` als Gerüst
- [x] `README.md` (Spielerbeschreibung kurz, lokal starten, Tests); Claude wird hier einmal als
  Mitwirkender erwähnt (einzige Stelle)

Tests:
- [x] Unit: Smoke-Test importiert `js/config.js` (Rundenoptionen 3/10/15, Voreinstellung 10)
- [x] Typprüfung läuft ohne Fehler
- [x] E2E: Seite lädt in allen Projekten, keine Konsolenfehler, Titel und `#app` vorhanden

Gate grün am 2026-12-20: 1 Unit-Test, Typprüfung, 10 E2E-Tests in fünf Projekten. Ordner wie `js/bots/`,
`cards/` und `icons/` entstehen mit den Phasen, die sie füllen; das Skript `bot-eval` zeigt bis Phase 6 ins
Leere.

Gate → Commit `Augur: Phase 1 – Gerüst und Testumgebung`.

## Phase 2 – Kernlogik: Karten, Regeln, Wertung

Ziel: PRD 3.1–3.5 und 3.7 als reine Logik.

- [x] `rng.js`: geseedeter Generator (wie Sudoku), `int(n)`, `shuffle(array)`
- [x] `cards.js`: 60 Karten mit eindeutiger ID 0–59 (52 Farbkarten 2–14, je 4 Zauberer und Narren mit
  Gestaltungsfarbe), Hilfsfunktionen `isWizard`, `isJester`, `suitOf`, `rankOf`
- [x] `deal.js` (oder Teil von `rules.js`): Mischen, Austeilen Runde n = n Karten, Trumpfkarte; letzte
  Runde des Spiels immer ohne Trumpf (auch bei 3 und 10 Runden, PRD 3.1 / F12); Narr → kein Trumpf;
  Zauberer → Trumpfwahl durch den Geber (Rückgabe „Wahl nötig“)
- [x] `rules.js`: `legalCards(state, player, settings)` mit beiden Varianten „Zauberer zuerst“
  (Voreinstellung: nächste Farbkarte bestimmt; alternativ frei), „Narr zuerst“, Bedienpflicht;
  `leadSuit(trick, settings)`; `trickWinner(trick, trump)`
- [x] Ansage: erlaubte Werte 0…n; Geberregel (Voreinstellung an) sperrt für den letzten Bieter den Wert,
  der die Summe auf die Stichzahl bringt
- [x] `scoring.js`: 20 + 10 je Stich bzw. −10 je Stich Abweichung; Rangliste mit geteilten Plätzen
- [x] `config.js`: Rundenoptionen, Voreinstellungen aller Einstellungen (PRD 3.8)

Tests (Unit):
- [x] Kartensatz: 60 Karten, IDs eindeutig, je Farbe 13 Werte, je 4 Zauberer und Narren
- [x] Trumpf: Zahlenkarte, Narr, Zauberer (Wahl nötig), letzte Runde bei 3/10/15 Runden ohne Trumpf
- [x] Bedienen und Stichgewinn: Tabellen-Tests für alle Fälle aus PRD 3.1/3.5, beide Varianten von
  „Zauberer zuerst“, nur Narren, Narr vor Zauberer, Trumpf gegen Farbe
- [x] Geberregel an/aus, gesperrter Wert nur für den letzten Bieter
- [x] Wertung und Rangliste inklusive Gleichstand
- [x] **Golden Traces:** alle Spielverläufe aus Phase 0 werden nachgespielt; jeder gespielte Zug ist
  erlaubt, jeder Stichgewinner und jede Punktzahl stimmt (Variante „nächste Farbkarte bestimmt“, wie die
  Python-App; der aufgezeichnete Trumpf wird übernommen, nicht neu berechnet)

Gate grün am 2026-12-20: 19 Unit-Tests (inklusive aller 300 Golden Traces), Typprüfung, 10 E2E-Tests.

Gate → Commit `Augur: Phase 2 – Kernlogik`.

## Phase 3 – Spielablauf als Zustandsmaschine

Ziel: ein komplettes Spiel ohne Oberfläche, steuerbar und speicherbar.

- [x] `state.js`: Zustände `DEAL`, `CHOOSE_TRUMP`, `BID`, `PLAY`, `TRICK_DONE`, `ROUND_DONE`,
  `GAME_OVER`; Aktionen `chooseTrump`, `bid`, `play`, `next`; erster Geber zufällig (Seed), Geber wechselt
  im Uhrzeigersinn, Ansage und erster Stich links vom Geber
- [x] Einstellungen werden beim Spielstart eingefroren; Änderungen gelten ab dem nächsten Spiel
  (Thema, Sprache, Tempo sofort – das betrifft nur die Oberfläche)
- [x] Serialisierung: vollständiger Zustand inklusive RNG-Stand als JSON; Wiederherstellen liefert
  identischen Weiterlauf
- [x] Platzhalter-Bot (erste erlaubte Karte, Ansage 0) für Ablauftests

Tests (Unit):
- [x] Ein volles Spiel mit 3, 10 und 15 Runden läuft mit Platzhalter-Bots durch; Rundenanzahl,
  Geberwechsel und Punktsummen stimmen
- [x] Ist der Mensch Geber und wird ein Zauberer aufgedeckt, geht der Ablauf in `CHOOSE_TRUMP`
- [x] Unerlaubte Aktionen (falscher Spieler, unerlaubte Karte, gesperrte Ansage) werden abgelehnt,
  ohne den Zustand zu ändern
- [x] Speichern und Laden an jedem Zustand ergibt denselben Spielverlauf wie ohne Unterbrechung

Gate grün am 2026-12-20: 26 Unit-Tests, Typprüfung, 10 E2E-Tests.

Gate → Commit `Augur: Phase 3 – Spielablauf`.

## Phase 4 – Bots I: Heuristiken, Stärkestufen, Stile

Ziel: PRD 4.2–4.3 ohne Suche; Stufe „Anfänger“ vollständig.

- [x] `bots/heuristics.js`: Handbewertung für die Ansage (Port von `estimate_hand_strength` /
  `heuristic_bid`), Spielen zum Gewinnen/Verlieren (Port von `heuristic_play`, Fehler „Hand von
  Spieler 0“ behoben)
- [x] Trumpfwahl als Geber: meiste Karten, dann höhere Wertsumme, dann feste Reihenfolge
- [x] `bots/profiles.js`: Parametermodell aus PRD 4.2 (`bid.*`, `play.*`, `trump.*`), drei Stufen,
  drei Stile je Stufe (vorsichtig/ausgewogen/angriffslustig), Zuordnung der Stile zu den Plätzen
- [x] `mistakeRate` und `bid.noise` über den Spiel-RNG
- [x] `bots/bot.js`: einheitliche Schnittstelle `decideBid`, `decideCard`, `decideTrump`

Tests (Unit):
- [x] Bots machen nur erlaubte Züge und Ansagen (1000 geseedete Runden, alle Stufen und Stile,
  beide Regelvarianten)
- [x] Geberregel wird von Bots eingehalten
- [x] Gleicher Seed → gleiche Entscheidungen
- [x] Stil „vorsichtig“ sagt bei gleicher Hand nicht mehr an als „angriffslustig“

Gate grün am 2026-12-20: 31 Unit-Tests, Typprüfung, 10 E2E-Tests. Bots bekommen nur ihre Sicht
(`bots/view.js`). Ihr Zufall stammt nicht aus dem Austeil-Generator, sondern wird je Entscheidung aus dem
Spiel-Seed und der Stellung abgeleitet: nach dem Laden gleich, und Denken verändert die Karten nicht.

Gate → Commit `Augur: Phase 4 – Heuristische Bots`.

## Phase 5 – Bots II: Suchverfahren A–D und Web Worker

Ziel: PRD 4.2, 4.4 und 4.6 – austauschbare Suchverfahren für Fortgeschritten und Experte.

- [x] Gemeinsame Bausteine in `bots/search/`: `determinize.js` (eindeutige Karten-IDs, Fehlfarben),
  `inference.js` (Gewichtung der Welten nach Ansagen, `none` / `voids` / `voids+bids`), `rollout.js`
  (ansagebewusste Rollout-Politik für alle Spieler), `evaluate.js` (Belohnung binär oder punktebasiert;
  Rundenende über die Zahl gespielter Stiche)
- [x] Schnittstelle `chooseCard(view, profile, rng)` mit Auswahl über `play.algorithm`; Budget als
  Rollout-Anzahl, harte Zeitgrenze nur als Schutz
- [x] **Variante A** (`bots/search/pimc.js`): Port des Python-Verfahrens – UCB über die eigenen Karten,
  heuristische Rollouts
- [x] **Variante B**: A mit Inferenz; **Ansage per Simulation** (`bid.method = simulate`): für jeden
  Ansagewert Welten durchspielen, beste erwartete Punktzahl wählen
- [x] **Variante C** (`bots/search/endgame.js`): exakte Mehrspieler-Suche je Welt ab
  `play.endgameCards` Karten je Hand (jeder Spieler maximiert seine Rundenpunkte; Zugsortierung,
  Transpositionstabelle), darüber Rollouts wie B
- [x] **Variante D** (`bots/search/ismcts.js`): Single-Observer-IS-MCTS mit echtem mehrstufigen Baum,
  gleiche Inferenz- und Ansage-Bausteine wie B
- [x] Kompakte Datenstrukturen (Karten als Integer, Hände als Bitmasken oder Typed Arrays)
  (umgesetzt: Karten als Integer, Nachschlagetabellen als Typed Arrays, Hände als Integer-Arrays – das
  genügt für das Budget, siehe Messwerte; keine Bitmasken)
- [x] `bots/bot.worker.js` + `bots/bot-client.js`: Berechnung im Worker; im Testmodus synchron im
  Hauptthread aufrufbar
- [x] Bot-Tempo: Pause zwischen Bot-Zügen (langsam/normal/schnell; „sofort“ nur als Testhaken)

Tests:
- [x] Unit: Determinisierung verteilt alle unbekannten Karten, gibt jedem Gegner die richtige Anzahl und
  beachtet Fehlfarben (Gegner ohne Herz erhält kein Herz)
- [x] Unit: Zauberer/Narren werden in der Determinisierung an Gegner verteilt, auch wenn der Bot einen hält
  (Regressionstest zum Python-Fehler)
- [x] Unit: Inferenz gewichtet Welten nach Ansagen (Spieler mit Ansage 0 hält seltener Zauberer)
- [x] Unit: Endspielsuche liefert in kleinen, von Hand nachgerechneten Stellungen den richtigen Wert und Zug
- [x] Unit: alle vier Varianten wählen in eindeutigen Endspiel-Stellungen den einzig richtigen Zug und
  spielen nur erlaubte Karten
- [x] Unit: Ansage per Simulation sagt mit einer Hand aus vier Zauberern in Runde 4 „4“ an, mit vier
  Narren „0“
- [x] Unit: gleicher Seed und gleiches Budget → gleiche Entscheidung (jede Variante)
- [x] Unit (Leistung): je Variante ein Experte-Zug in der 15. Runde unter einer großzügigen Zeitgrenze
  auf dem Laptop; Werte festgehalten, iPad-Werte in Phase 12; daraus Startwert für `play.endgameCards`
- [x] E2E: während ein Bot rechnet, reagiert die Seite (geprüft mit der Testseite
  `tests/e2e/bot-harness.html`; es gibt noch keinen Einstellungsdialog – diese Prüfung folgt in Phase 9)

Messwerte (Laptop, 2026-12-20, während nebenher der Vergleichslauf der Python-Bots lief, also eher zu
hoch): Experte-Zug in Runde 15 mit 4000 Rollouts A 273 ms, B 293 ms, C 319 ms, D 339 ms. Exakte Suche
in Runde 8 mit 200 Welten, Median/Maximum: 2 Karten 51/102 ms, 3 Karten 0,7/1,2 s, 4 Karten 34/45 s.
Daraus `play.endgameCards = 3`.

Gate grün am 2026-12-20: Unit-Tests, `typecheck`, E2E in allen fünf Projekten.

Gate → Commit `Augur: Phase 5 – Suchverfahren`.

## Phase 6 – Statistische Validierung der Bots

Ziel: PRD 4.5 und 4.6 – Verfahren auswählen und belegen, dass die **drei Stufen** Anfänger,
Fortgeschritten und Experte sich unterscheiden.

**Umfang (Entscheidung des Nutzers, 2026-12-20):** Die langen Läufe prüfen nur die drei Stufen (H1–H3).
Zurückgestellt sind die Stile (H4–H6) und der Verfahrensvergleich mit Experten-Budget; die Stile bleiben
im Spiel, gelten aber als nicht validiert. Bisherige Messungen: `reference/bot-profiling/`.

- [x] `tools/bot-eval.mjs`: N Partien mit festen Seeds, Sitzpositionen rotiert, Konfiguration
  (Stufen/Stile/Varianten je Platz, Rundenzahl, Regelvarianten, Budget) per Kommandozeile; CSV je
  Partie/Runde/Spieler nach `tools/out/` (nicht eingecheckt)
- [x] `design/bot-eval.ipynb` (Python, pandas, scipy) nach dem Vorbild von Wizard `docs/bot_eval.ipynb`:
  Kennzahlen je Variante und Stufe, Tests für H1–H3 und H8, Diagramme; Ergebnisse im Notebook eingecheckt
- [x] Probelauf zur Bestimmung des nötigen Stichprobenumfangs
- [x] **Verfahrensvergleich (H8) zuerst:** Varianten A–D bei gleichem Budget (Fortgeschritten) gegeneinander;
  Wahl der Variante für Fortgeschritten und Experte in `bots/profiles.js`, Begründung in dieser Datei
  (2026-12-20, 1000 Partien à 15 Runden, je Variante ein Sitz: **D** 294 Punkte, C 268, B 262, A 240;
  Siegquote 35 / 26 / 26 / 19 %; D gegen jede andere p < 10⁻⁷, C gegen B nicht unterscheidbar (p = 0,2).
  Daher `algorithm: "D"` für beide Stufen. Mit Experten-Budget nicht verglichen, zurückgestellt.)
- [x] Danach Hauptlauf für die Stufen (mindestens 500 Partien à 15 Runden je Vergleich)
- [x] Parameter in `bots/profiles.js` justieren, bis H1–H3 erfüllt sind (Stufe „Fortgeschritten“ neu gebaut, siehe unten); H7 dokumentieren
  (Vergleich mit `reference/python-bot-baseline.md`)
- [x] Ergebnis-Zusammenfassung unten in dieser Datei (Abschnitt „Ergebnisse der Bot-Validierung“)

Tests:
- [x] Unit: `bot-eval` mit 50 Partien à 3 Runden läuft, CSV hat die erwarteten Spalten, Experte erzielt
  im Mittel mehr Punkte als Anfänger (fester Seed, deterministisch)
- [x] Hauptlauf und Notebook sind kein Teil des Gates, aber Voraussetzung für das Abhaken dieser Phase

Gate grün am 2026-12-20: Unit-Tests, `typecheck`, E2E in allen fünf Projekten.

Gate → Commit `Augur: Phase 6 – Statistische Bot-Validierung`.

## Phase 7 – Karten

Ziel: PRD 5.4 und 9.2 – 52 Farbkarten von RevK angepasst, Zauberer und Narren mit Hut-Symbol, eigene
Rückseite.

- [x] **RevK-Karten beschaffen:** Download-Seite <https://www.me.uk/cards/> und Lizenzangabe in den Dateien
  prüfen (CC0); Variante mit einfachem Pik-Ass; Originaldateien und Herkunftsnotiz unter
  `augur/assets/cards/revk/` ablegen
  (CC0 steht auf der Download-Seite; die SVG-Dateien selbst enthalten keine Lizenzangabe)
- [x] Jede Figuren- und Sonderkarte hat ein Bild (Bube, Dame, König, Zauberer, Narr; PRD 5.4)
- [x] **Probebogen zuerst** (`tools/card-sheet.html`, Bilder in `reference/cards/`): Kandidaten von
  game-icons.net und eigene Zeichnungen; der Nutzer hat am 2026-12-20 die **eigenen Zeichnungen** gewählt
- [x] `js/cardart.js` (reine Funktion, ohne DOM): `cardSvg(card, {lang, theme})` liefert einen SVG-String
  auf Basis der RevK-Pfade
- [x] Zweifarbiges Blatt (Pik und Kreuz schwarz, Herz und Karo rot; Vorgabe des Nutzers vom 2026-12-20,
  ersetzt das vierfarbige Blatt); die Gewänder der Bildkarten behalten die Farben von RevK,
  das Blau ist dunkler (`#17377A`, Wahl des Nutzers)
- [x] Eckzeichen je Sprache: B/D/K/A (de) bzw. J/Q/K/A (en), Ziffern 2–10; Buchstaben als eigene Pfade
- [x] Zauberer und Narren mit dem selbst gezeichneten **Hut-Symbol** und Farbsymbol; Buchstaben Z/N
  (de) bzw. W/J (en)
- [x] Rückseite mit eigenem Motiv, im Stil passend zu RevK
- [x] Größe optimieren (gemeinsame Pfade für Farbsymbole wiederverwenden, unnötige Präzision kürzen),
  damit der Precache der PWA klein bleibt
- [x] `augur/assets/LICENSES.md`: RevK (CC0, Nennung gewünscht), ggf. Schrift; Nennung auch im README

Tests:
- [x] Unit: für alle 60 Karten gültiges SVG (parsbar, `viewBox` gesetzt), Eckzeichen passen zu Rang und
  Sprache (B/D/K bzw. J/Q/K, Z/N bzw. W/J), zwei Farbtöne, keine externen Verweise (`href` auf
  fremde Dateien, Webfonts)
- [x] Unit: jede Datei unter `assets/` ist in `LICENSES.md` aufgeführt
- [x] E2E (nur `desktop`): Screenshot der Vorschauseite als Baseline, nach Durchsicht freigegeben

Gate → Commit `Augur: Phase 7 – Karten`.

## Phase 8 – Spieltisch, Layout und Farbthemen

Ziel: PRD 5.1–5.3 – der Tisch zeigt den Spielzustand; noch ohne Dialoge.

- [x] Vorlage ist der besprochene Layout-Entwurf [mockups/table-layout.html](mockups/table-layout.html);
  Stichanzeige nach PRD 5.1 (Kästchen, Runden 1–10 gleich groß, 11–15 schmaler)
- [x] `view.js`: Titelzeile mit Symbolen, Rundenzähler und Status, Trumpf und angespielte Farbe,
  drei Bots (links, oben, rechts) mit Namen, Stil und Stichanzeige (PRD 5.1),
  Stich in der Mitte, eigene Hand unten (bis 15 Karten, bei Bedarf überlappend), Punktetabelle rechts oben
- [x] Layout mit CSS Grid für iPad quer (1080–1194 × 810–834) und Full HD; Größen relativ zur Höhe;
  Sicherheitsabstände (`env(safe-area-inset-*)`); Drehhinweis im Hochformat
- [x] `css/themes.css`: Navy (Voreinstellung) und Dunkelgrün mit den Werten aus PRD 5.3 als
  CSS-Variablen
- [x] Animationen: Karte in den Stich, Stich zum Gewinner; `prefers-reduced-motion` beachtet
- [x] Hervorhebung des Spielers am Zug

Tests:
- [x] E2E (Layout-Projekte): ein Stichkästchen ist in Runde 1 und 10 gleich breit; die Reihe in Runde 15
  ist nicht breiter als in Runde 10
- [x] E2E: ein geseedetes Spiel mit „sofort“-Bots läuft bis zum Ende, Punktetabelle und Stichanzeigen stimmen
  mit dem Zustand überein
- [x] E2E (Layout-Projekte): nichts überlappt oder ragt aus dem Bildschirm, Hand mit 15 Karten passt
- [ ] E2E (Layout-Projekte): Screenshot-Baselines je Thema, nach Durchsicht freigegeben
  (Tests und Baselines sind da und grün; die Durchsicht durch den Nutzer steht aus)
- [x] E2E: Themenwechsel ändert die CSS-Variablen ohne Neuladen

Gate grün am 2026-12-20: 52 Unit-Tests, `typecheck`, 70 E2E-Tests in allen fünf Projekten.

Gate → Commit `Augur: Phase 8 – Spieltisch und Layout`.

## Phase 9 – Bedienung und Dialoge

Ziel: PRD 3.3, 3.4, 3.7, 3.8, 5.1 – das Spiel ist vollständig bedienbar.

- [x] Karte spielen per Tippen/Klick; erlaubte Karten hervorgehoben, unerlaubte gedimmt, Hinweis bei
  unerlaubtem Tipp
- [x] Ansagedialog: bisherige Ansagen, eigene Position, Summe, gesperrter Wert bei Geberregel
- [x] Trumpfwahl-Dialog, wenn der Mensch Geber ist und ein Zauberer aufgedeckt wird
- [x] Rundenende-Dialog (oben, letzter Stich bleibt sichtbar), Spielende-Dialog mit Rangliste
- [x] Abschnitt **„Credits“** im Einstellungsdialog: fremde Ressourcen mit Autor, Quelle und Lizenz-Link
  (PRD 9.2), Text aus `i18n.js`
- [x] Einstellungsdialog: Rundenzahl 3/10/15 (Voreinstellung 10), Bot-Stärke (Voreinstellung
  Fortgeschritten), Geberregel (an), Zauberer zuerst (nächste Farbkarte bestimmt), Bot-Tempo (normal),
  Farbthema (Navy), Sprache (Gerätesprache); Stirnrunde erst in Phase 13
- [x] **Hilfe-Popup mit den Spielregeln** (PRD 5.6): Text aus `design/spielregeln.md` als
  `js/rules-text.js` (zunächst Deutsch), Kasten „In diesem Spiel gilt“ mit den aktiven Einstellungen,
  Markierung der aktiven Variante, Inhaltsverzeichnis mit Sprungmarken; öffnen über das ?-Symbol, Taste H
  und die Info-Symbole neben „Zauberer zuerst“ und „Geberregel“ im Einstellungsdialog; schließen per
  Schaltfläche, Tippen außerhalb, Escape; Bot-Zug pausiert während das Popup offen ist
- [x] Stichübersicht, „Spiel läuft – fortsetzen oder neu?“
- [x] Tastenkürzel am Desktop: N = neues Spiel, S = Einstellungen
- [x] Barrierefreiheit von Anfang an: Rollen und Beschriftungen für Karten und Dialoge, Fokusführung
- [x] E2E (aus Phase 5): während ein Bot rechnet, öffnet sich der Einstellungsdialog

Tests:
- [x] E2E: ein Spiel mit 3 Runden komplett von Hand gespielt (Ansage, Karten, Rundenende, Spielende,
  neues Spiel)
- [x] E2E: gesperrter Ansagewert bei Geberregel an, frei bei aus
- [x] E2E: Trumpfwahl erscheint mit einem Seed, bei dem der Mensch Geber ist und ein Zauberer kommt
- [x] E2E: unerlaubte Karte lässt sich nicht spielen, beide Varianten von „Zauberer zuerst“
- [x] E2E: jede Einstellung wirkt (Regeln ab nächstem Spiel, Thema/Sprache/Tempo sofort)
- [x] E2E: Tastenkürzel
- [x] E2E: Credits im Einstellungsdialog nennen jede Ressource aus `assets/LICENSES.md`
- [x] Unit: `rules-text.js` enthält alle Abschnitte aus `spielregeln.md` und beide Varianten mit ihren
  Optionen; die eingesetzten Einstellungen entsprechen dem Spielzustand
- [x] E2E: Hilfe-Popup öffnet über ?-Symbol, Taste H und die Info-Symbole (Sprung zum richtigen Abschnitt);
  „In diesem Spiel gilt“ zeigt nach Ändern der Einstellungen und neuem Spiel die neuen Werte; schließt per
  Escape und Tippen außerhalb; während es offen ist, spielt kein Bot
- [x] E2E (Layout-Projekte): Popup ohne Zoomen lesbar, scrollt, nichts ragt aus dem Bildschirm

Gate grün am 2026-12-20: 52 Unit-Tests, `typecheck`, 70 E2E-Tests in allen fünf Projekten.

Gate → Commit `Augur: Phase 9 – Bedienung und Dialoge`.

## Phase 10 – Sprache und Persistenz

Ziel: PRD 5.5 und 6.

- [x] `i18n.js`: alle Texte in Deutsch und Englisch (Basis: Katalog aus `web_app/i18n.py`), Startsprache
  aus der Gerätesprache, Umschalten in den Einstellungen und über das Symbol
- [x] Englische Fassung der Spielregeln in `js/rules-text.js` (übersetzt aus `design/spielregeln.md`,
  Quelle der Übersetzung: `design/rules-en.md`)
- [x] `storage.js`: Einstellungen und laufendes Spiel nach jedem Zug in `localStorage` (Präfix `augur.`);
  beim Öffnen „Spiel läuft – fortsetzen oder neu?“; robust, wenn `localStorage` fehlt oder wirft
- [x] Spielergebnisse so speichern, dass eine spätere Statistik (Release 2) sie auswerten kann

Tests:
- [x] Unit: jeder verwendete Schlüssel existiert in beiden Sprachen; keine verwaisten Schlüssel
- [x] E2E: Sprachwechsel ändert alle sichtbaren Texte, das Hilfe-Popup und die Buchstaben auf
  Zauberer/Narren
- [x] Unit: deutsche und englische Regeltexte haben dieselbe Abschnittsstruktur
- [x] E2E: Neuladen mitten im Stich, nach einer Runde und im Spielende-Dialog setzt korrekt fort
- [x] E2E: mit werfendem `localStorage` lädt und läuft das Spiel trotzdem

Gate grün am 2026-12-20: 60 Unit-Tests, `typecheck`, 88 E2E-Tests in allen fünf Projekten.

Gate → Commit `Augur: Phase 10 – Sprache und Persistenz`.

## Phase 11 – PWA, Offline, GitHub Pages

Ziel: PRD 7 – nach dem ersten Laden offline spielbar, installierbar auf dem iPad.

- [x] `manifest.webmanifest` (Name „Augur“, `start_url`/`scope` `./`, `standalone`, Themenfarben), Icons
  192/512/maskable, `apple-touch-icon`, `apple-mobile-web-app-*`-Meta-Tags
- [x] `sw.js` mit Precache aller Dateien, `VERSION`-Konstante, Löschen alter Caches, Übernahme und
  einmaliges Neuladen wie Sudoku
- [x] Registrierung nur unter `https` oder `localhost`; alle URLs relativ; keine fremden Anfragen
- [x] Läuft unter dem Unterpfad `/niceties/augur/`
- [x] Eintrag im Repo-`README.md` (Tabelle der Projekte) und Hinweis in `../CLAUDE.md` des Repos

Tests:
- [x] Unit: Precache-Liste in `sw.js` entspricht den tatsächlich genutzten Dateien
- [x] E2E: Offline-Test (einmal online laden, offline schalten, neu laden, Spiel starten und mehrere Stiche
  spielen, Bot-Worker arbeitet)
- [x] E2E: keine Anfrage an fremde Herkunft während eines ganzen Spiels
- [x] E2E: Unterpfad und Update (neue `VERSION` ersetzt alten Cache)
- [x] E2E: Manifest gültig, Icons laden

Befund (2026-12-20): In Playwright-WebKit lädt der Modul-Worker der Bots offline nicht. `bot-client.js`
rechnet dann im Seiten-Thread weiter (getestet). Ob das auf dem echten iPad vorkommt, klärt die Prüfliste
in Phase 12.

Gate grün am 2026-12-20: 63 Unit-Tests, `typecheck`, 125 E2E in allen fünf Projekten.

Gate → Commit `Augur: Phase 11 – PWA und Offline`.

## Phase 12 – Feinschliff, Barrierefreiheit, Abnahme

Ziel: PRD 11 – Release-Reife ohne Stirnrunde.

- [x] axe-Prüfung auf Tisch und allen Dialogen in allen Themen; Kontrast WCAG AA
- [x] Farbe ist nie das einzige Unterscheidungsmerkmal (Haken/Kreuz, Kartenfarben mit Symbolen)
  (geprüft 2026-12-20: die roten Kästchen wiederholt die Zahl „gemacht / angesagt“, spielbare Karten
  sind angehoben, die anderen abgedunkelt)
- [ ] Leistung auf dem echten iPad: Experte-Zug höchstens etwa 1 s, Oberfläche flüssig
- [ ] Manuelle Prüfliste auf dem iPad (Safari und Homescreen-App): Layout, Bedienung, Offline im
  Flugmodus, Fortsetzen nach Beenden, kein Zoomen/Scrollen
- [ ] PRD-Akzeptanzkriterien (PRD 11) einzeln auf Tests abgebildet (Tabelle unten)
- [ ] GitHub Pages: Live-URL prüfen (Pages ist für das Repo bereits aktiv), Link in den README-Dateien
  (2026-12-20: <https://peterwazinski.github.io/niceties/augur/> ausgeliefert; `tools/live-check.mjs` prüft die
  Live-Seite in Chromium und WebKit: Service Worker, 41 Dateien im Cache, offline spielbar, keine Fehler;
  Link im Repo-README; offen: Prüfung auf dem echten iPad)

Tests:
- [x] E2E: axe-Prüfungen grün
- [ ] Vollständige Regression aller Unit- und E2E-Tests in allen Projekten

Gate → Commit `Augur: Phase 12 – Feinschliff und Abnahme`.

## Phase 13 – Stirnrunde und Hochformat (letzte Entwicklungsphase von Release 1)

Ziel: PRD 3.6 – Variante für die erste Runde, Voreinstellung aus; PRD 5.2 – spielbares Hochformat auf dem
iPad.

- [x] Einstellung „Stirnrunde“ (an/aus, aus) im Einstellungsdialog und in `config.js`
- [x] Zustandsmaschine: in Runde 1 bei „an“ ist die eigene Karte verdeckt, die der Bots offen; nach allen
  Ansagen wird aufgedeckt
- [x] Anzeige der offenen Bot-Karten an ihren Plätzen, eigene Karte mit Rückseite
- [x] Bot-Ansage in der Stirnrunde (eigene Karte unbekannt, fremde sichtbar): statt Stichproben werden alle
  möglichen eigenen Karten durchgerechnet (`bots/headband.js`), das ist die genaue Wahrscheinlichkeit; Ansage 1 ab
  3/7 (Wertung: +30/−10 gegen +20/−10), Rauschen und Neigung der Stufe wirken darauf. Der Trumpf bei Zauberer als
  Trumpfkarte wird nach derselben Rechnung gewählt
- [x] Abschnitt „Stirnrunde“ in `design/spielregeln.md`, im Hilfe-Popup (de/en) und im Kasten „In diesem
  Spiel gilt“ ergänzt
- [x] Hochformat auf dem iPad spielbar: eigenes Grid-Layout statt Drehhinweis; Stichanzeige als Info-Blase
  statt Kästchen (PRD 5.1)

Tests:
- [x] Unit: Bots sehen in der Stirnrunde fremde, aber nicht die eigene Karte; Ansage-Wahrscheinlichkeit
  in eindeutigen Fällen (eigener Zauberer sichtbar für andere) plausibel
- [x] Unit: bei „aus“ ist Runde 1 unverändert (Regression)
- [x] E2E: Stirnrunde an – eigene Karte verdeckt, Bot-Karten offen, nach der Ansage aufgedeckt
- [x] E2E (`ipad-portrait`): ein Spiel mit 3 Runden ist bedienbar, nichts ragt aus dem Bildschirm, Info-Blase
  statt Kästchen; Screenshot-Baseline
- [x] Vollständige Regression

Hinweise (2026-12-20): Die Stirnrunde braucht keine neue Phase der Zustandsmaschine; ob die eigene Karte
verdeckt ist, ergibt sich aus Runde 1, Einstellung und Phase (`rules.headbandBidding`). Die Bots bekommen
über `BotView.seen` die fremden Karten und eine leere eigene Hand, bis alle angesagt haben. Das Ansagefenster
sitzt in dieser Runde unten, damit die offenen Karten sichtbar bleiben. Hochformat: iPad (ab 700 px Breite)
spielbar, iPhone zeigt weiter den Drehhinweis (Release 2). Im Hochformat zeigt die Punktetabelle nur die laufende
Runde und die Summe. Die Screenshots (`portrait-table`, `headband-navy`) sind noch nicht vom Nutzer abgenommen.

Gate → Commit `Augur: Phase 13 – Stirnrunde und Hochformat`; danach Release 1.0 (`sw.js`-`VERSION` erhöhen, README).

---

## Release 2 (nicht Teil dieses Plans)

- Lokale Statistik (PRD 6, Entscheidung F9)
- Optional: iPhone-Layout; tiefere Suche für die Stufe Experte

## Zuordnung der Akzeptanzkriterien

| PRD 11 | Test(s) |
|---|---|
| Volles Spiel mit 3/10/15 Runden offline auf iPad und Desktop | `pwa.play.spec.js` (offline), `game.play.spec.js` (3 Runden); 10/15 Runden: Unit `controller`/`state`; echtes iPad offen |
| Alle Regeln aus PRD 3 als Unit-Tests, jede Einstellung in beiden Stellungen | `tests/unit/` (Regeln, Zustand), `game.play.spec.js` |
| Trumpfwahl bei aufgedecktem Zauberer mit Mensch als Geber | `game.play.spec.js` |
| Hilfe-Popup: alle Regeln in beiden Sprachen, aktive Einstellungen | `rules-text.test.js`, `game.play.spec.js` |
| Statistische Validierung H1–H6 belegt, H7 dokumentiert | Phase 6 (H4–H6 zurückgestellt), `design/bot-eval.ipynb` |
| Sprache, Thema, laufendes Spiel bleiben nach Neustart erhalten | `storage.play.spec.js`, `storage.test.js` |
| Keine Netzwerkanfrage nach dem ersten Laden; keine Grafiken unklarer Herkunft | `pwa.play.spec.js`, `assets/LICENSES.md` |

## Risiken

- **Kartenstil:** Figuren von RevK (Stil um 1870) und moderne Hut-Icons müssen zusammenpassen; deshalb
  Probebogen am Anfang von Phase 7. Sollte die RevK-Lizenz bei der Prüfung nicht wie beschrieben gelten,
  ist Byron Knoll mit eigenem Pik-Ass die Ausweichlösung.
- **Bot-Stärke auf dem iPad:** Rollout-Zahlen und `play.endgameCards` für Experte gegebenenfalls nach der
  Messung in Phase 12 senken; H1–H6 danach erneut prüfen.
- **Aufwand der Varianten C und D:** Bleibt einer der beiden in Phase 5 deutlich hinter dem Zeitplan,
  wird er zurückgestellt (Kästchen offen mit Begründung); A und B genügen für die drei Stufen.
- **WebKit-Unterschiede** (Worker, Service Worker, Safe Areas): früh im Projekt `ipad-landscape` und auf
  dem echten Gerät prüfen.
- **Golden Traces:** Unterschiede zwischen Python und Augur bei bewusst geänderten Regeln (Trumpfwahl des
  Menschen, eindeutige Karten-IDs) dürfen die Regeltests nicht verfälschen; aufgezeichnete Entscheidungen
  werden nachgespielt, nicht neu berechnet.

## Ergebnisse der Bot-Validierung

Stand 2026-12-20. Alle Läufe: 15 Runden, Geberregel an, feste Seeds, Sitze rotiert (jeder spielt jede Hand);
Rohdaten und Auswertung in `design/bot-eval.ipynb` und `design/reference/bot-profiling/`.

**Entscheidung des Nutzers:** Zwei Stufen, die sich kaum unterscheiden, werden nicht beide behalten. Eine
Stufe wird so umgebaut, dass sie in der Mitte zwischen schwächster und stärkster liegt.

**Erste Fassung (1000 Partien):** Anfänger 20, Fortgeschritten 301 und 299, Experte 319 Punkte. Experte
gegen Fortgeschritten nur +19 Punkte (rund 6 %), Siegquote 41 gegen 33 %: zu nah beieinander, und der
Abstand zum Anfänger (280 Punkte) war 15-mal so groß wie der zwischen den oberen beiden.

**Umbau:** „Fortgeschritten“ ist jetzt eine Suche mit nur 20 Rollouts (Variante D, Fehlfarben, keine
Endspielsuche) und heuristischer Ansage mit Rauschen 0,2. Eichung gegen drei Anfänger (Punkte des
Kandidaten): reine Heuristik 0 (auch ohne Fehler und Rauschen), 3 Rollouts 86, 10 Rollouts 142, 14 Rollouts
182, 20 Rollouts 202; Vergleichswerte alte Fortgeschrittene 306, Experte 326. Eine Heuristik allein reicht
nicht für die Mitte, weil ihre Ansagen nur in 30 % der Fälle stimmen. Mit 12 Rollouts lag die Stufe am
echten Tisch noch zu tief (140), mit 20 trifft sie die Mitte.

**Ergebnis am Tisch Anfänger / Fortgeschritten / Experte / Fortgeschritten (400 Partien):**

| Stufe | Punkte | Streuung | Siegquote | Trefferquote |
|---|---|---|---|---|
| Anfänger | 72 | 108 | 3 % | 36 % |
| Fortgeschritten | 191 (zwei Sitze) | 111 | 19 % | 50 % |
| Experte | 310 | 103 | 63 % | 67 % |

- **H1** erfüllt: Experte − Fortgeschritten +120 Punkte (Welch p = 2·10⁻⁶⁴), Fortgeschritten − Anfänger
  +119 (p = 5·10⁻⁶⁰); die Mitte liegt genau zwischen den Enden (191 gegen 191 als Mittelwert von 72 und 310).
- **H2** erfüllt: Siegquote (Chi-Quadrat p < 10⁻¹³) und Trefferquote (p < 10⁻⁶⁸) trennen alle drei Paare.
- **H3** erfüllt: Anfänger gegen drei Fortgeschrittene (600 Partien) gewinnt in 10,3 % der Partien
  (99-%-Intervall 7,4–13,9 %, Grenze 15 %); 103 Punkte gegen 190.
- **H7:** Die Python-Bots (12.600 Partien, ohne Geberregel) unterscheiden sich kaum: Siegquote
  Fortgeschritten 36,2 %, Intermediate 34,5 %, Experte 34,2 % (Punkte 156 / 152 / 151); nur Anfänger
  (22 %, 94 Punkte) und die Stile „vorsichtig“ und „angriffslustig“ fallen ab. Augurs Experte schlägt
  die Fortgeschrittenen mit 63 % Siegquote deutlich; die Stufen trennen also besser als in der
  Python-Version. Die Zahlen sind nur grob vergleichbar (Geberregel, Seeds, Besetzung).
- **H8** (500 Rollouts, erste Fassung der Stufe): D 294 Punkte, C 268, B 262, A 240; D gewählt.
- **Nicht geprüft:** Stile (H4–H6) und der Verfahrensvergleich mit Experten-Budget; die drei Stile sind im
  Spiel, gelten aber als nicht validiert.
- **Rechenzeit:** Fortgeschritten rund 5 ms je Entscheidung, Experte rund 1 s je Zug und Runde (Laptop);
  Zeiten auf dem iPad folgen in Phase 12.


## Nach dem Release

Änderungswünsche nach Release 1.0 kommen hierher (abgehakt, wenn erledigt) und, wo sich das Verhalten
ändert, in die PRD.

Vor Release 1.0, aus den Prüfungen auf dem iPad und am Desktop (2026-12-21), Version 3:

- [ ] iPad: Titelzeile 25 px tiefer in der installierten App (Sichtprüfung auf dem iPad offen)
- [x] Stirnrunde: Ansage- und Trumpffenster schmaler, Test „keine Karte verdeckt“ (quer und hoch)
- [x] Desktop: Schrift in Einstellungen und Regeln 2 pt kleiner
- [x] Einstellungen gruppiert, Versionszeile
- [x] Stirnrunde ist Voreinstellung (auf Geräten mit gespeicherten Einstellungen bleibt der gespeicherte Wert)
- [x] Sprachknopf der Titelzeile entfernt
- [x] Fehler behoben: „aktiv“ stand im Regel-Popup beim falschen Eintrag der Stirnrunde
- [x] Gegner: feste Stärke je Bot, „Leicht / Mittel / Schwer“ wählt die Besetzung, Stile aus dem Spiel
      entfernt (PRD 4.3). Die drei Mischungen sind nicht statistisch validiert.

Arbeitsweise Version 4: entwickelt in der Sandbox auf Branch `augur-v4`. Je Punkt eine Zeile **Sandbox:** mit
Commit und Prüfstand. Die WebKit-Tests, zuerst für den Laptop vorgesehen, laufen seit 2026-12-24 auf GitHub
Actions (Ablauf in [../CLAUDE.md](../CLAUDE.md), „Tests auf GitHub Actions“); ein Kästchen wird abgehakt, wenn
der Lauf dort grün ist. Wo unten „Laptop offen“ oder „Baseline neu“ steht, gilt jetzt: GitHub Actions.
Ausgangsstand in der Sandbox (2026-12-23, `5d38011`): Unit-Tests und Typprüfung grün, E2E `desktop` 51/51 grün
(Screenshot-Tests gegen Linux-Baselines der Sandbox).

Anmerkungen nach der Umsetzung (2026-12-23), Version 4 – Entwürfe auf der Design-Fläche
<https://claude.ai/artifact/Dhq4nSw7P4EF4igt3Whs5e> (privat):

- [x] Ansagedialog: Summe der bisherigen Ansagen aus „Bisher angesagt“ entfernen (PRD 3.4; `dialogs.js`,
      Text `bidSumValue` nur noch, wo er sonst gebraucht wird); Unit- oder E2E-Test, dass der Dialog keine Summe
      zeigt
      **Sandbox (2026-12-23, Commit „Augur: v4 – no bid sum in the bid dialog“):** `dialogs.js` zeigt nur noch
      „Bisher angesagt: Bot 1: 0, …“ (Klasse `bids-so-far`); die Summe bleibt in der Rundeninfo links. Neuer
      E2E-Test „the bid dialog lists the bids so far without their sum“ in `game.play.spec.js`. Außerdem
      `VERSION` in `sw.js` und `APP_VERSION` auf **4** (einmal für ganz Version 4). Grün: Unit 72/72, Typprüfung,
      E2E `desktop` `game.play` 17/17. **Laptop offen:** volle Suite (WebKit). **Baseline neu** (der Ansagedialog
      ist eine Zeile kürzer): `table.play.spec.js` „the forehead round looks as intended“ (`headband-navy-*`, alle
      Projekte mit Baseline).
- [x] Geber: im Code bereits zufällig (geprüft am 2026-12-23); kein Fehler, keine Änderung (PRD F21)
- [x] Hochformat iPad überarbeiten nach PRD 5.2 (freigegeben, F24): Kartenbreite aus verfügbarer Breite und
      Kartenzahl berechnen (Richtwerte in PRD 5.2); Info-Zeile, Punkte als eine Zeile mit
      aufklappbarer Tabelle, niedrigerer Tisch, Hand in zwei Reihen mit größeren Karten, nicht spielbare Karten
      deckend abgedunkelt; E2E-Layouttests `ipad-portrait` anpassen, Screenshot-Baselines neu
      **Sandbox (2026-12-23, Commit „Augur: v4 – revised iPad portrait layout“):** Nur CSS im Block
      `@media (orientation: portrait) and (min-width: 700px)` in `base.css` plus:
      `index.html` Knopf `#scoreLine` in `.info` (sonst ausgeblendet); `view.js` setzt `--rows`/`--per-row` an
      `#hand` und fügt ab 6 Karten ein `span.row-break` ein (im Querformat unsichtbar; Schleife über
      `button.card`, damit der Umbruch nicht als Karte zählt); `scoreLine()` schreibt „Spielstand ▾ / Du 120 · B1 …“;
      `dialogs.scoreTable()` öffnet die volle Tabelle (`#scoreDialog`, Klon von `#score`); `controller.js` verdrahtet
      den Knopf; i18n `scoreTitle`, `botShort`. Kartenbreite per CSS:
      `min(9.6rem, (100cqw + (n−1)·1rem)/n, (100cqh − 1.2rem)/(1,4·r − 0,25·(r−1)))` mit `.hand` als
      Size-Container, 2. Reihe um ¼ Kartenbreite überlappt. Tisch 42vh, Stich als kompaktes Kreuz
      (Reihen 3.7rem/3.7rem/Karte), Ansagefenster `top: 6.8rem`. Die Abdunkelung war schon deckend
      (`filter` auf dem Bild), keine Änderung. Gemessen (Chromium 820 × 1180): 10 Karten 5 + 5 à 150 px,
      15 Karten 8 + 7 à ca. 100 px (vorher ca. 60 px).
      Tests in `portrait.spec.js`: neu „one score line instead of the score panel…“ und „the hand lies in two
      rows from 6 cards…“; der Test mit der Info-Blase prüft die Punktezeile nicht mehr (Panel ausgeblendet).
      Grün in der Sandbox: Unit 72/72, Typprüfung, E2E `desktop` + `desktop-fullhd` + Chromium-Nachbildungen
      von `ipad-portrait`, `ipad-landscape`, `iphone` (zusammen 172 Tests). Einmal schlug in einem Lauf mit drei
      Projekten „no bot moves while the rules are open…“ wegen der langsamen Sandbox (Experten-Bot > 15 s) fehl,
      einzeln grün; auf dem Laptop beobachten. **Laptop offen:** `ipad-portrait` in WebKit (Safari: `cqw`/`cqh`
      ab iOS 16). **Baseline neu:** `portrait.spec.js` „the table looks as intended“ (`portrait-table-ipad-portrait`).
- [x] iPhone im Querformat nach PRD 5.2 (F27): zuerst Entwurf „iPhone quer“ auf der Design-Fläche; dann
      Media Query für Querformat mit Höhe unter 500 px: Info-Zeile statt Seitenspalten, kompakter Tisch, Hand in
      einer Reihe (ca. 56 × 78 px, Überlappung ab ca. 12 Karten), Schrift ≥ 12 px, Tippflächen ≥ 44 pt,
      Safe-Area-Abstände; neues Playwright-Projekt `iphone-landscape` (WebKit, `iPhone 13 landscape`) plus
      Test bei 750 × 340 und 667 × 375: nichts abgeschnitten, keine Karte verdeckt, Tippflächen groß genug
      **Sandbox (2026-12-23, Commit „Augur: v4 – iPhone landscape layout“):** Statt eines gezeichneten Entwurfs
      zeigen Screenshots des echten Layouts (Chromium, 844 × 390, 750 × 342, 667 × 375) den Stand; der Nutzer
      bekam sie im Dialog. Umsetzung nur in `base.css`: Block
      `@media (orientation: landscape) and (max-height: 500px)` (Info-Zeile und Knöpfe in einer Reihe, Titel nur
      für Screenreader, Punkte-Panel weg, `#scoreLine` wie im iPad-Hochformat, Sitze kompakt mit Info-Blase,
      Stich als Kreuz 3.4rem-Karten, Hand in einer Reihe mit `--cw = min(4.2rem, (100cqw + (n−1)·1.1rem)/n)`,
      Ansagefenster unter dem oberen Sitz, Rundenergebnis über dem ganzen Tisch) und
      `… and (max-width: 720px)` (Beschriftungen zweizeilig, damit die Punktezeile passt). Grundschrift
      `clamp(12px, …, 14px)`, Beschriftungen mindestens 10 px, Knöpfe mindestens 44 px. `view.js` setzt dazu
      `--count` an `#hand`. Neues Playwright-Projekt `iphone-landscape` (`iPhone 13 landscape`, 750 × 342,
      WebKit) mit `tests/e2e/phone-landscape.spec.js` (7 Tests: Layout bei 15 Karten, Schrift/Tippflächen, ganzes
      Spiel, Punktezeile, Stirnrunde, axe, Screenshot); die anderen Projekte ignorieren die Datei.
      Grün in der Sandbox: Unit 72/72, Typprüfung, E2E `desktop`, `desktop-fullhd` und die Chromium-Nachbildungen
      von `iphone-landscape`, `iphone`, `ipad-portrait`, `ipad-landscape` (195 Tests). **Laptop offen:** alles in
      WebKit, vor allem `iphone-landscape`; **Baseline neu:** `phone-landscape-table-iphone-landscape` (gibt es
      noch nicht, wird beim ersten Lauf geschrieben – danach ansehen). Nicht geprüft: echtes iPhone mit Notch
      (`env(safe-area-inset-*)`) – bitte einmal auf dem Gerät ansehen.
- [ ] iPhone-Hochformat (Release 2): Layout nach Entwurf, Hand in zwei Reihen bis 10 Karten, ab 11 Karten in
      drei Reihen (F22), Dialoge als Blatt von unten; Playwright-Projekt `iphone` wird vom Drehhinweis zum vollen Spiel
- [x] Bussard-Gestaltung für alle Layouts (PRD 5.7, F23): Farben, Kapitälchen-Schrift, Bussard-Wappen,
      Wasserzeichen, Kopf am Spieler am Zug, Federn als Stichanzeige, Statustexte de/en; Bussardkopf
      sauber zeichnen oder frei lizenziertes Icon wählen; Verzierungen in beiden Themen Navy (Gold) und Dunkelgrün (Kupfer), Farbwerte nach PRD 5.7 (F25); Punktetafel
      „Spielstand“, Statuszeile „Du bist dran“ (F26); Webfonts mit OFL-Lizenz in den Precache
      oder Systemschrift, Credits und `LICENSES.md` ergänzen, `sw.js`-`VERSION` erhöhen
      **Sandbox (2026-12-23, Commit „Augur: v4 – buzzard design in both themes“):** Bussardkopf und Federn selbst
      gezeichnet (`assets/bussard/head.svg`, `feather.svg`, `feather-open.svg`), eingesetzt als CSS-Maske in der
      Linienfarbe des Themas: Wappen vor „Augur“ (`.titlebar h1::before`), Wasserzeichen hinter dem Stich
      (`.trick::before`, 12 % Deckkraft), kleiner Kopf am Namen des Spielers am Zug (`.seat.turn .name::before`).
      Stichkästchen sind Federn: offen = Umriss, gewonnen = gefüllt, bei getroffener Ansage grün (`.hit`, gesetzt
      in `view.js`), über der Ansage rot; die Haken ✓/✗ entfallen. `themes.css` neu mit den Werten aus PRD 5.7
      (`--panel`, `--table`, `--line`, `--muted`, `--hit` neu). Schrift Cormorant SC Bold (Latin, 20 KB, aus
      `@fontsource/cormorant-sc` 5.3.1) in `assets/fonts/` mit `OFL.txt`, für Titel, Runde, Namen, „Spielstand“.
      Punkte-Panel mit Überschrift „Spielstand“ (`index.html`, in Bernstein statt Kupfer wegen Kontrast, axe);
      Statuszeile „Du bist dran“ / „Your turn“; Credits und `assets/LICENSES.md` ergänzt; Precache um Schrift und
      SVGs erweitert, der Unit-Test liest dafür jetzt auch `url("…")` aus den CSS-Dateien. Tisch mit Linienrand
      (auf dem iPhone 1 px, Stirnrunden-Karten dort etwas kleiner, damit nichts den Stich berührt); der
      Geber-Hinweis bricht bei schmalen Sitzen in eine eigene Zeile um. `table.play.spec.js` erwartet jetzt den
      neuen Dunkelgrün-Hintergrund `#0F261D`. VERSION bleibt 4.
      Grün in der Sandbox: Unit 72/72, Typprüfung, E2E `desktop`, `desktop-fullhd` und die Chromium-Nachbildungen
      aller anderen Projekte (186 Tests). **Laptop offen:** volle Suite in WebKit (Safari: `mask` mit
      `-webkit-mask`, Schrift laden). **Baseline neu – alle Screenshot-Tests außer dem Kartenblatt:**
      `table-navy-*`, `table-darkgreen-*`, `headband-navy-*` (`table.play.spec.js`), `portrait-table-ipad-portrait`,
      `phone-landscape-table-iphone-landscape`. Bitte Wasserzeichen und Federn in beiden Themen ansehen.

**Tests auf GitHub Actions (2026-12-24):** Lauf 51571428152 (`ccaad0a`, mit `[update-snapshots]`) erzeugte die
12 Linux-Baselines, angesehen; Lauf 51573205971 (`999e207`) mit Screenshot-Vergleich: Unit, Typprüfung und alle
sechs Playwright-Projekte (Chromium und WebKit) grün, E2E ca. 8 Minuten. Damit sind die vier Punkte oben
abgehakt. Offen vor der Auslieferung: Sichtprüfung auf echtem iPad und iPhone (Safari, Notch), Merge nach `main`
nach Freigabe durch den Nutzer.
