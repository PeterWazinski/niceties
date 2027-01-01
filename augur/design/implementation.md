# Augur – Implementationsplan

Setzt [augur-prd.md](augur-prd.md) um; „PRD 3.4“ verweist auf deren Abschnitte. Stand: **2027-01-01,
Release 1.2 (Version 9)**. Die Phasen 0–13 von Release 1 und die Änderungen von Version 4 sind umgesetzt; ihr Verlauf steht in
der Git-Historie (Commits `Augur: Phase N – …` und `Augur: v4 – …`). Diese Datei zeigt nur noch, was gilt und
was offen ist.

## Arbeitsregeln

Es gelten die Regeln aus [../../CLAUDE.md](../../CLAUDE.md), für Augur so:

1. **Branch, Push, GitHub Actions.** Größere Arbeit auf einem eigenen Branch; jeder Push startet die volle
   Testsuite auf GitHub Actions ([../../.github/workflows/augur.yml](../../.github/workflows/augur.yml)). Nach
   `main` (= Auslieferung) nur, was dort grün war. Ein roter Lauf auf dem Branch wird im selben Arbeitspunkt
   behoben, nicht wiederholt.
2. **Testtor je Arbeitspunkt:** Unit (`npm test`) und Typprüfung (`npm run typecheck`) grün; E2E in allen
   sechs Projekten grün (auf GitHub Actions); keine übersprungenen, `.only`- oder Quarantäne-Tests,
   `retries: 0`; neue Tests decken den Punkt ab.
3. **Kästchen** werden abgehakt, wenn der Punkt geliefert und der Lauf auf GitHub Actions grün ist. Diese Datei
   gehört zum Commit.
4. **Version:** Ändern sich ausgelieferte Dateien, `VERSION` in `sw.js` und `APP_VERSION` in `js/config.js`
   gemeinsam erhöhen (einmal je Auslieferung). Der Workflow bricht ab, wenn das fehlt.
5. **Commits:** Author und Committer Peter Wazinski <p.wazinski@gmx.de>, keine `Co-Authored-By`- oder
   Claude-Zeilen; Nachricht englisch, `Augur: …`.
6. **Technik:** ES-Module, JSDoc, kein Framework, kein Build-Schritt; reine Logik ohne DOM; aller Zufall über
   `rng.js` mit Seed; kein sichtbarer Text im Code, nur `i18n.js`-Schlüssel.
7. **Dokumente:** PRD und dieser Plan zeigen den aktuellen Stand, keine Entscheidungsgeschichte. Ändert sich
   Verhalten, wird die PRD im selben Commit angepasst.

## Testumgebung

| Projekt | Gerät | Was läuft |
|---|---|---|
| `iphone` | iPhone 13 hoch (390 × 664), WebKit | `phone-portrait.spec.js`, Smoke, PWA, Worker |
| `iphone-landscape` | iPhone 13 quer (750 × 342), WebKit | `phone-landscape.spec.js`, Smoke, PWA, Worker |
| `ipad-portrait` | iPad gen 7 hoch, WebKit | `portrait.spec.js` und allgemeine Specs |
| `ipad-landscape` | iPad gen 7 quer, WebKit | alle `*.play.spec.js`, Screenshots |
| `desktop` | Chromium 1280 × 800 | alle `*.play.spec.js`, Kartenblatt, Screenshots |
| `desktop-fullhd` | Chromium 1920 × 1080 | alle `*.play.spec.js`, Screenshots |

- Zuordnung über eigene Spec-Dateien und `testIgnore` je Projekt (keine `test.skip`).
- `tests/e2e/helpers.js`: Spiel mit Seed öffnen (`address(seed, …)`), bis zu einem Zustand spielen
  (`playOn`), Layout prüfen (`assertLayout`: nichts überlappt oder ragt hinaus).
- **Screenshot-Baselines** nur für Linux, erzeugt auf GitHub Actions: Commit-Nachricht mit
  `[update-snapshots]` → Lauf mit `--update-snapshots`, der Workflow committet die Bilder auf den Branch.
  Danach ansehen. Lokal vergleicht Playwright keine Screenshots (`ignoreSnapshots` ohne `CI`).
- **Versionsprüfung:** `node tools/check-version.mjs <basis>` – schlägt fehl, wenn sich gegenüber `<basis>`
  ausgelieferte Dateien geändert haben, `VERSION` aber nicht erhöht wurde, oder wenn `VERSION` und
  `APP_VERSION` verschieden sind. Läuft im Workflow vor allen anderen Tests (Basis `origin/main`);
  lokal: `npm run check:version`.
- `tests/fixtures/traces/`: 300 Spielverläufe der Python-App für die Regeltests (Golden Traces).
- Bot-Simulator: `npm run bot-eval -- --help`.

## Stand

| Bereich | Umgesetzt | Wichtigste Dateien |
|---|---|---|
| Regeln und Ablauf (PRD 3) | alle Regeln und Hausregeln, Stirnrunde, Zustandsmaschine, Speichern/Laden | `rules.js`, `deal.js`, `scoring.js`, `state.js` |
| Bots (PRD 4) | drei Stufen, Besetzungen, Varianten A–D (D im Einsatz), Worker mit Rückfall | `bots/`, `bots/search/`, `bots/profiles.js` |
| Karten (PRD 5.4) | 60 SVG-Karten, zwei Sprachen, Rückseite | `cardart.js`, `cardart-data.js`, `assets/cards/` |
| Oberfläche (PRD 5.1–5.3) | Querformat, iPad hoch, iPhone quer und hoch; zwei Themen | `view.js`, `dialogs.js`, `css/base.css`, `css/themes.css` |
| Gestaltung (PRD 5.7) | Bussard, Federn, Cormorant SC | `assets/bussard/`, `assets/fonts/` |
| Regeln-Popup (PRD 5.6) | de/en, aktive Einstellungen | `rules-text.js`, `spielregeln.md`, `rules-en.md` |
| Sprache, Speicher (PRD 5.5, 6) | de/en, `localStorage` mit Rückfall | `i18n.js`, `storage.js` |
| PWA (PRD 7) | offline, installierbar, Unterpfad, Update über `VERSION` | `sw.js`, `manifest.webmanifest` |

Letzter vollständiger Lauf: GitHub Actions, 2026-12-24, Version 4 – Unit, Typprüfung und alle sechs
Playwright-Projekte grün (E2E etwa 8 Minuten).

## Version 5 – iPhone hoch (2026-12-24, Branch `augur-v5`)

- [x] Layout nach PRD 5.2 (`@media (orientation: portrait) and (max-width: 699px)` in `base.css`, für niedrige
      Bildschirme kleinere Stichkarten); Hand in zwei bzw. drei Reihen (`view.js`: Umbrüche `.r2`/`.r3`,
      Variablen `--rows-phone`, `--per-row-phone`; das iPad hoch zeigt nur `.r2`); Stärke der Gegner als eigener
      `span.level` (Name und Trennpunkt `span.sep` getrennt); Fenster des Spiels über dem Tisch, übrige Fenster
      als Blatt von unten; Hinweis „Gerät drehen“ samt Text `rotate` entfernt. `VERSION` 5.
      Tests: `phone-portrait.spec.js` (7 Tests: Reihen bei 5/10/15 Karten, Schrift und Tippflächen, ganzes Spiel,
      Spielstand als Blatt, Stirnrunde, axe, Screenshot) im Projekt `iphone`; Smoke-Test ohne Drehhinweis.
      GitHub Actions: der erste Lauf fand in WebKit ein von der offenen Bot-Karte verdecktes Ansagefenster in der
      Stirnrunde (behoben: offene Karten der seitlichen Gegner am äußeren Rand, Fenster schmaler und unter dem
      oberen Sitz); Baselines erzeugt und angesehen; Vergleichslauf grün. Der Abstand um den Punkt zwischen Name
      und Stärke kommt jetzt aus `.name .sep` (Flex-Elemente verlieren äußere Leerzeichen).

## Offen

- [x] **Prüfung auf dem iPhone** (quer und hoch, Version 5): durch den Nutzer, 2026-12-25, ohne Befund
- [x] **Prüfung auf dem iPad** (Safari und Homescreen-App, Version 5): durch den Nutzer, 2026-12-25, ohne Befund
- [x] **Leistung auf dem iPad:** Bots laut Nutzer normal schnell (2026-12-25; Eindruck beim Spielen, nicht mit der
      Uhr gemessen). Falls Experte-Züge später zu langsam wirken: `rollouts` bzw. `endgameCards` senken, H1–H3
      neu prüfen
- [x] **Offline auf dem iPad:** Spiel im Flugmodus funktioniert, Bots spielen normal (Nutzer, 2026-12-25). In
      Playwright-WebKit lädt der Modul-Worker offline nicht; `bot-client.js` rechnet dann im Seiten-Thread
- [x] **Abnahme der Screenshots** (Baselines in `tests/e2e/*-snapshots/`): Layout auf iPhone und iPad vom Nutzer
      abgenommen (2026-12-25)
- [x] **Release 1.0:** README, `RELEASE = "1.0"` in `config.js` (Einstellungen zeigen „Augur 1.0 · Version 6“),
      `VERSION` 6, Tag `augur-1.0`

## Weiterentwicklung (PRD 9)

- [ ] Lokale Statistik

- [ ] Besetzungen „Leicht“ und „Schwer“ mit dem Simulator prüfen
- [ ] Tiefere Suche für Experte (nach der Leistungsmessung auf dem iPad)

## Bot-Validierung

Stand der Profile in `bots/profiles.js` (PRD 4.3), gemessen 2026-12-20 mit `tools/bot-eval.mjs`, 15 Runden,
Geberregel an, Sitze rotiert; Rohdaten und Auswertung in `design/bot-eval.ipynb` und
`design/reference/bot-profiling/`.

Tisch Anfänger / Fortgeschritten / Experte / Fortgeschritten, 400 Partien:

| Stufe | Punkte | Streuung | Siegquote | Trefferquote der Ansagen |
|---|---|---|---|---|
| Anfänger | 72 | 108 | 3 % | 36 % |
| Fortgeschritten | 191 | 111 | 19 % | 50 % |
| Experte | 310 | 103 | 63 % | 67 % |

- **H1** erfüllt: Experte − Fortgeschritten +120 Punkte (Welch p = 2·10⁻⁶⁴), Fortgeschritten − Anfänger +119
  (p = 5·10⁻⁶⁰); Fortgeschritten liegt genau in der Mitte.
- **H2** erfüllt: Siegquote (Chi-Quadrat p < 10⁻¹³) und Trefferquote (p < 10⁻⁶⁸) trennen alle Paare.
- **H3** erfüllt: Anfänger gegen drei Fortgeschrittene gewinnt 10,3 % (99-%-Intervall 7,4–13,9 %, 600 Partien).
- **H8:** bei 500 Rollouts D 294 Punkte, C 268, B 262, A 240 (1000 Partien; D gegen jede andere p < 10⁻⁷).
- Rechenzeit (Laptop): Fortgeschritten etwa 5 ms je Entscheidung, Experte bis etwa 1 s je Zug in Runde 15.
  Exakte Endspielsuche: 3 Karten je Hand 0,7 s (Median), 4 Karten 34 s, daher `endgameCards = 3`.
- Nicht validiert: die Mischungen „Leicht“ und „Schwer“ (gleiche Stufen, andere Besetzung).

## Akzeptanzkriterien und Tests

| PRD 10 | Tests |
|---|---|
| Volles Spiel offline (3/10/15 Runden) | `pwa.play.spec.js`, `game.play.spec.js`, `phone-landscape.spec.js`; 10/15 Runden: `state.test.js`; echte Geräte: vom Nutzer geprüft (2026-12-25) |
| Regeln und Einstellungen | `tests/unit/` (Regeln, Zustand, Golden Traces), `game.play.spec.js`, `settings.play.spec.js` |
| Hilfe-Popup | `rules-text.test.js`, `game.play.spec.js` |
| H1–H3, H8 | Abschnitt „Bot-Validierung“, Unit-Test des Simulators |
| Speichern nach Neustart | `storage.test.js`, `storage.play.spec.js` |
| Keine Netzwerkanfragen, Herkunft der Grafiken | `pwa.play.spec.js`, `pwa.test.js` (Precache, Lizenzliste) |
| Barrierefreiheit | `a11y.play.spec.js`, axe in `phone-landscape.spec.js` |

## Risiken

- **WebKit unter Linux ist nicht Safari:** Masken, Container-Abfragen (`cqw`/`cqh`, ab iOS 16), Schrift-Laden und
  Safe Areas nach größeren Layout-Änderungen wieder auf echten Geräten prüfen.
- **Rechenzeit:** Der Test „no bot moves while the rules are open…“ wartet auf den Experten-Bot (Zeitlimit 15 s);
  auf langsamen Maschinen knapp. Bei Zeitüberschreitung den Test robuster machen, nicht wiederholen lassen.
- **Golden Traces** spiegeln die Python-Regeln (nächste Farbkarte bestimmt, automatische Trumpfwahl);
  aufgezeichnete Entscheidungen werden nachgespielt, nicht neu berechnet.

## Nach dem Release

Änderungswünsche nach Release 1.0 kommen hierher (abgehakt, wenn erledigt) und, wo sich das Verhalten ändert,
in die PRD.

- [x] **Release 1.1 (2026-12-27):** Homescreen-Icon und Kartenrückseite (z. B. die eigene verdeckte Karte in der
      Stirnrunde) zeigten noch das Auge; jetzt das Bussard-Medaillon (`buzzardMedallion()` in `cardart.js`,
      `tools/make-icons.mjs`, neue PNGs in `icons/`). `VERSION` 7, `RELEASE` 1.1. Unit-Test: Rückseite enthält den
      Bussard-Pfad, gleich mit `assets/bussard/head.svg`. Baselines neu (Stirnrunde, Kartenblatt).

### Version 8 – Layout (Wünsche vom 2027-01-01)

Reihenfolge: erst Trumpffeld, Stirnrunde, Spielende und Titelzeile, dann Summe und Ansagefenster zusammen. `VERSION` und
`APP_VERSION` auf 8.

- [x] **Trumpffeld** (PRD 5.1): iPad hoch, iPhone hoch und quer zeigen große Eckzeichen statt der Karte, auch
      für Zauberer und Narr. Tests in den Projekten `ipad-portrait`, `iphone`, `iphone-landscape`.
- [x] **Bot-Worker, der still nicht anläuft** (PRD 4.2): ohne Lebenszeichen nach 5 s rechnen die Bots in der
      Seite. Unit-Test. (Gefunden als wackeliger Test in WebKit: Spiel blieb bei „Bot 3 ist am Zug“ stehen.)
- [x] **Sprung zur Regel** (PRD 5.6): Fokus geht mit auf die Regel, Safari blieb sonst gelegentlich oben stehen.
- [x] **Handkarten auf dem iPhone** (PRD 5.1): ebenfalls große Eckzeichen, nebeneinander ohne Überlappung. Test in
      allen Projekten, auch mit 15 Karten.
- [x] **Stichkarten auf dem iPhone** (PRD 5.1): Karten im Stich (hoch und quer) als große Eckzeichen, iPad und
      Desktop unverändert. Test in allen Projekten.
- [x] **Stirnrunde** (PRD 3.6): „Bisher angesagt“ entfällt; Satz zur Position nur noch, wenn der Mensch Geber
      ist. Tests für beide Fälle; die offenen Karten bleiben frei.
- [x] **Spielende** (PRD 3.7): zwei Pokale neben der Überschrift.
- [x] **Knopf „Neues Spiel“** (PRD 5.1): in der Titelzeile rechts neben dem Zahnrad, Symbol Karte mit Plus als eigene Zeichnung;
      aus den Einstellungen entfernen. Tests in allen Layouts (Platz in der Titelzeile, Nachfrage bei laufendem
      Spiel).
- [x] **Summe aus der Rundeninfo entfernen** (PRD 3.4, 5.1), alle Layouts.
- [x] **Neues Ansagefenster** (PRD 3.4): Spieler wie am Tisch, Summe „Bisher angesagt: N Stiche“ (Einzahl
      „1 Stich“). Tests in allen Layouts, auch Runde 15 auf dem iPhone quer (alles sichtbar, Tippflächen
      mindestens 44 px), axe.
- [x] Bestehende Tests zum Ansagefenster anpassen, Hilfe-Texte auf Hinweise zur Summe prüfen, neue
      Screenshot-Baselines ansehen.

### Release 1.2 (2027-01-01)

- [x] `RELEASE` 1.2, `VERSION` 9; Version 8 damit als Release, Tag `augur-1.2`.
