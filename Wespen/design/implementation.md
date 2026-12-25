# 6 Wespen sind zu viel – Implementationsplan

Stand: 2026-12-25 · Release 1.0 (Version 5), abgeschlossen; bekannter Punkt für später: Namensprüfung vor einer kommerziellen Verwertung (PRD 8)

Setzt [wespen-prd.md](wespen-prd.md) um; „PRD 3.5“ verweist auf deren Abschnitte. Zeigt nur, was gilt und was offen
ist; der Verlauf steht in Git.

**Überblick**

| Phase | Ergebnis | Sichtbar für den Nutzer |
|---|---|---|
| 1 Gerüst | Projekt, Schrift, Farben, Testumgebung | – |
| 2 Regeln und Zustand | vollständiges Spiel ohne Oberfläche | – |
| 3 Karten | alle 104 Karten als SVG | Kartenblatt zum Ansehen |
| 4 Spieltisch | spielbar in allen Layouts, einfache Bots, ohne Animation | **Vorschau 1** auf iPad und iPhone 13 |
| 5 Ablauf und Animation | nachvollziehbares Aufdecken und Anlegen, Tempo | Vorschau 2 |
| 6 Dialoge, Einstellungen, Speichern | vollständige Bedienung, Fortsetzen | – |
| 7 Bots | ein Bot-Typ mit drei Suchtiefen, Worker, statistischer Nachweis | Vorschau 3 |
| 8 Hilfe | Spielregeln de/en | – |
| 9 Abschluss | offline, barrierefrei, auf echten Geräten geprüft | **Release 1.0** |

## Arbeitsregeln

Es gelten [../../CLAUDE.md](../../CLAUDE.md) und [../CLAUDE.md](../CLAUDE.md), hier so:

1. **Phasen der Reihe nach**, auf dem Branch `wespen`. Jede Phase endet mit einem Commit `Wespen: phase N – <title>`,
   einem Push und einem grünen Lauf auf GitHub Actions.
2. **Testtor je Phase:** `npm test`, `npm run typecheck` und alle Playwright-Projekte grün; keine übersprungenen Tests,
   `retries: 0`; die neuen Tests decken alle Punkte der Phase ab.
3. **Kästchen** erst abhaken, wenn der Punkt geliefert und grün ist. Diese Datei gehört zum Commit der Phase.
4. **Vorschau und Auslieferung:** GitHub Pages zeigt nur `main`. Vorschauen und Release kommen mit `git merge --no-ff` nach
   `main`; ab der zweiten Auslieferung vorher `VERSION` und `APP_VERSION` erhöhen. Bis Release 1.0 steht in der README
   des Repos kein „Play“-Link.
5. **Aus Augur kopieren heißt anpassen:** nur übernehmen, was gebraucht wird; keine Reste von Trumpf, Ansage oder Farben.
   Augur selbst bleibt unverändert.
6. Ändert sich Verhalten, wird die PRD im selben Commit angepasst.

## Architektur

### Module

| Datei | Aufgabe | Herkunft |
|---|---|---|
| `js/config.js`, `js/types.d.ts` | Konstanten, Typen, Voreinstellungen | Vorlage, erweitert |
| `js/rng.js` | geseedeter Zufall | Vorlage |
| `js/cards.js` | Karten 1–104, Wespen je Karte | neu |
| `js/deal.js` | Mischen, Austeilen, Startreihen | neu |
| `js/rules.js` | Zielreihe, Anlegen, Nehmen | neu |
| `js/scoring.js` | Wertung, Spielende, Rangliste | neu, Rangliste nach Augur |
| `js/state.js` | Zustandsmaschine, Speichern/Laden des Zustands | neu, Muster Augur |
| `js/cardart.js` | Karten, Rückseite, Wabe als SVG-Text | neu, Ziffern aus Augur, Wespe aus `mockups/quelle/` |
| `js/view.js` | zeichnet den Tisch aus dem Zustand | neu |
| `js/steps.js` | Schritte und Zeiten der Animation | neu |
| `js/animation.js` | spielt die Schritte ab, Überspringen | neu |
| `js/controller.js` | fragt Mensch und Bots, hält das Tempo | Muster Augur, Ablauf neu |
| `js/dialogs.js` | alle Dialoge | Grundgerüst Augur |
| `js/storage.js`, `js/i18n.js`, `js/main.js` | Speicher, Texte, Start | Vorlage, erweitert |
| `js/rules-text.js` | Regeltext de/en, erzeugt von `tools/build-rules.mjs` | neu |
| `js/bots/` | `bot.js`, `view.js`, `sim.js`, `pimc.js`, `bot-client.js`, `bot.worker.js` | Client und Worker aus Augur, Rest neu |

Ohne DOM und unter Node testbar: alles außer `view`, `animation`, `controller`, `dialogs`, `storage`, `main`.

### Begriffe im Code

Runde = `turn` (1–10), Durchgang = `round`, Stiche = `stings`, Wespennest = `nest`, Reihe = `row` (0–3). Spieler 0 ist der Mensch.

### Zustand

Serialisierbares Objekt; `apply(state, action)` gibt einen neuen Zustand zurück und wirft bei unerlaubten Aktionen
`IllegalActionError` (wie in Augur).

| Feld | Inhalt |
|---|---|
| `version`, `seed`, `rng`, `settings` | Format, Zufall, Einstellungen des Spiels |
| `phase` | `DEAL`, `CHOOSE`, `PLACE`, `CHOOSE_ROW`, `ROUND_DONE`, `GAME_OVER` (PRD 7) |
| `round`, `turn` | laufender Durchgang, laufende Runde |
| `hands`, `rows` | Handkarten je Spieler, Karten je Reihe |
| `chosen` | gewählte, noch verdeckte Karte je Spieler oder `null` |
| `queue` | aufgedeckte, noch nicht angelegte Karten, aufsteigend |
| `nests` | genommene Karten je Spieler im laufenden Durchgang |
| `history`, `totals` | Stiche je Durchgang, Spielstand |
| `event` | letzter Anlegeschritt: `{ player, card, row, kind: "add" \| "full" \| "low", taken, stings }` |

Aktionen: `next`, `choose { player, card }`, `chooseRow { player, row }`. Die Spielerzahl ist `hands.length`.

### Ablauf im Controller

1. Zu Beginn von `CHOOSE` werden die drei Bots gefragt, aus einer Sicht ohne `chosen`. Ihre Antworten kommen sofort in den
   Zustand, ohne sichtbar zu werden. Der Mensch kann währenddessen wählen.
2. Haben alle gewählt: gemeinsam aufdecken, dann `next` je Karte; die Ansicht spielt `event` ab.
3. Bei `CHOOSE_ROW` wählt der Betroffene; ein Bot sieht dabei alle aufgedeckten Karten der Runde.
4. Gespeichert wird nach jedem `apply`, nicht erst nach der Animation. Nach dem Laden beginnt die Anzeige beim gespeicherten
   Zustand, ohne die letzte Animation zu wiederholen.

## Testumgebung

| Projekt | Gerät | Was läuft |
|---|---|---|
| `iphone` | iPhone 13 hoch (390 × 664), WebKit | alle Specs |
| `iphone-landscape` | iPhone 13 quer (750 × 342), WebKit | alle Specs |
| `ipad-portrait` | iPad gen 7 hoch (810 × 1080), WebKit | alle Specs |
| `ipad-landscape` | iPad gen 7 quer (1080 × 810), WebKit | alle Specs |
| `desktop` | Chromium 1280 × 800 | alle Specs, Kartenblatt |

- Weitere Größen prüft `layout.spec.js` durch Ändern des Fensters: iPhone-App 390 × 844 und 844 × 390, iPad Air 4 820 × 1180 und
  1180 × 820 (Mockup und Testgerät des Nutzers), Full HD 1920 × 1080.
- `tests/e2e/helpers.js`: Spiel mit Seed öffnen, bis zu einem Zustand spielen, `assertLayout` (nichts überlappt, ragt
  hinaus oder scrollt; Tippflächen ≥ 44 px; Schrift ≥ 11 px).
- Testschalter in der Adresse: `?seed=`, `?speed=slow|fast|instant`, `?auto` (ein Bot spielt für den Menschen), `?test` (gespeichertes Spiel, Zustand für Tests lesbar).
- Screenshot-Baselines nur auf GitHub Actions (`[update-snapshots]`), danach ansehen.

## Phasen

### Phase 1 – Gerüst

- [x] Projekt aus der Vorlage angelegt, Workflow läuft auf GitHub Actions
- [x] PRD und Layout-Mockup
- [x] PRD und dieser Plan vom Nutzer freigegeben
- [x] Thema „Sommertag“ (PRD 5.6) in `css/themes.css`; Umschalter und zweites Thema der Vorlage entfernt
- [x] Baloo 2 Bold als Datei unter `assets/fonts/` (aus `@fontsource/baloo-2`), Lizenztext und `assets/LICENSES.md`
- [x] App-Icon mit Wespe (`tools/make-icons.mjs`), Farben in Manifest und `index.html`

Tests:
- [x] Unit: jede Datei unter `assets/` steht in `LICENSES.md`; Schrift im Precache
- [x] E2E: Smoke-Test der Vorlage ohne Themenwechsel

### Phase 2 – Regeln und Zustand

- [x] `cards.js`: Wespen je Karte (PRD 3.2)
- [x] `deal.js`: 10 Karten je Spieler, 4 Startreihen, geseedet (PRD 3.3)
- [x] `rules.js`: Zielreihe, drei Fälle des Anlegens (PRD 3.5)
- [x] `scoring.js`: Durchgangswertung, Spielende ab 66, Rangliste mit geteilten Plätzen (PRD 3.6)
- [x] `state.js`: Zustandsmaschine, `event`, `serialize`/`restore`

Tests (Unit):
- [x] Kartentabelle: 104 Karten, 171 Stiche, Anzahl je Wespenzahl
- [x] alle Prüfbeispiele aus PRD 3.7, dazu Grenzfälle: Karte 1, Karte 104, Reihe wechselt innerhalb einer Runde das Ende, volle
      Reihe direkt nach „Zu niedrig“
- [x] unerlaubte Aktionen: fremde oder schon gespielte Karte, zweimal wählen, Reihenwahl zur falschen Zeit
- [x] Spielende bei 65, 66 und mehr; Gleichstand beim Sieg; kein Ende mitten im Durchgang
- [x] 1000 zufällige Partien mit 4 und je 100 mit 3 und 5 Spielern: jede ausgeteilte Karte existiert genau einmal, Reihen 1–5
      Karten und aufsteigend, höchstens ein „Zu niedrig“ je Runde, jede Partie endet
- [x] Speichern und Laden nach **jeder** Aktion einer Partie ergibt denselben weiteren Verlauf

### Phase 3 – Karten

- [x] `cardart.js`: Handkarte 100 : 140, Reihenkarte 100 : 116, Rückseite, Wabe des Stichzählers (PRD 5.5)
- [x] Ziffernpfade 2–9 aus Augur, 0 und 1 wie im Mockup; dreistellige Zahlen passen in die Karte
- [x] Wespe und Anordnungen für 1, 2, 3, 5 und 7 aus `mockups/quelle/Karte.dc.html`, Gefahrenfarben
- [x] `tools/card-sheet.html`: alle 104 Karten auf einer Seite zum Ansehen

Tests:
- [x] Unit: jede Karte ist gültiges SVG, zeichnet die richtige Zahl von Wespen, `aria-label` in beiden Sprachen
- [x] E2E (`desktop`): Screenshot des Kartenblatts

### Phase 4 – Spieltisch

- [x] `view.js` und `css/base.css`: vier Layouts nach PRD 5.4 und Mockup, Maße aus CSS-Variablen und Container-Einheiten;
      Demo der Vorlage entfernt
- [x] Installierte iPad-App: Titelzeile 25 px unter der Statusleiste wie in Augur (PRD 5.4); auf dem iPhone und im
      Browser keine Verschiebung
- [x] iPad 1080 × 810: schmaler als das Mockup (1180 × 820); Reihen und Seitenspalten skalieren mit
- [x] Stichzähler als eigene Spalte (PRD 5.1), vorerst immer an
- [x] `controller.js`: volles Spiel mit einem Tipp je Karte, Reihenwahl, Statuszeile; die Karten erscheinen nacheinander mit kurzer
      Pause an ihrer Reihe, noch ohne Bewegung
- [x] Heuristik und `bots/view.js`: einfache Bots, damit das Spiel spielbar ist
- [x] Texte in `i18n.js` (de/en)
- [x] Vorläufiges Durchgangs- und Spielende sowie Knöpfe für neues Spiel und Sprache anstelle von Hilfe und Einstellungen
      (Phasen 6 und 8 ersetzen sie)
- [x] **Vorschau 1** nach `main` ausgeliefert
- [x] Vorschau 1 vom Nutzer gespielt; Rückmeldungen in Phase 5 umgesetzt. 25 px und iPhone 13 quer stehen in der Prüfliste (Phase 9)

Tests:
- [x] Unit: Bot-Sicht enthält weder fremde Hände noch `chosen`; Bots wählen immer eine erlaubte Karte
- [x] E2E alle Projekte: `assertLayout` mit 10 Handkarten und mit einer vollen Reihe, in allen Größen der Testumgebung
- [x] E2E alle Projekte: Reihenwahl bei zu niedriger Karte (fester Seed), gespielte Karte sichtbar, alle vier Reihen
      antippbar
- [x] E2E: mit Statusleiste und 25 px Abstand passt der Tisch auf das iPad Air 4 (hoch und quer)
- [x] E2E `iphone`, `iphone-landscape`, `ipad-landscape`, `desktop`: ein volles Spiel bis zum Ende

### Phase 5 – Ablauf und Animation

- [x] `steps.js` (Schritte und Zeiten, ohne DOM) und `animation.js`: Aufdecken, Karte und Zielreihe markieren, Karte an die Reihe,
      sechste Karte neben die Reihe, Reihe ins Nest, „+8“ (PRD 5.2)
- [x] Reihenfolge 1–4 an den aufgedeckten Karten
- [x] Zeiten nach PRD 5.3 als Daten in `config.js` (`PACES`); wählbar ab Phase 6, zum Testen `?speed=slow` und `?speed=fast`
- [x] Tippen auf den Tisch überspringt bis zum Ende der Runde oder bis zur Reihenwahl des Menschen; der Tipp, der eine Karte
      spielt, und ein Doppeltipp überspringen nichts
- [x] `prefers-reduced-motion`: Ein- und Ausblenden statt Bewegung
- [x] Beim Drehen des Geräts oder Ändern der Fenstergröße endet die Animation der laufenden Karte, der Tisch stimmt
- [x] Aus Vorschau 1: „Nest“ und „Stand“ des Menschen und der Bots auch im Querformat neben Statuszeile und Namen
- [x] **Vorschau 2** nach `main` ausgeliefert
- [x] Vorschau 2 vom Nutzer geprüft: Animation gut verständlich, Tempo „normal“ bleibt der Standard

Tests:
- [x] Unit: Schritte und Zeiten je Art des Anlegens
- [x] E2E: Reihenfolge der angelegten Karten, Überspringen, Halt bei der Reihenwahl, reduzierte Bewegung, Drehen während der
      Animation; danach stimmt der Tisch mit dem Zustand überein
- [x] E2E: Nest und Stand aller Spieler sichtbar in allen Layouts

### Phase 6 – Dialoge, Einstellungen, Speichern

- [x] Durchgangsende (Stiche des Durchgangs, Spielstand), Spielende (Rangliste, „Neues Spiel“); Spielstand aller Durchgänge über
      den Knopf „Durchgang …, Runde …“ in der Titelzeile
- [x] Einstellungen nach PRD 3.8: Schwierigkeit, Tempo, Sprache, Stichzähler; „Neues Spiel“, Credits und Version. Knöpfe für
      Sprache und neues Spiel in der Titelzeile entfallen
- [x] Stichzähler aus: Spalte entfällt, Reihen mittig, Kartengröße unverändert
- [x] Speichern nach jeder Aktion, „Weiterspielen?“ (fortsetzen oder neues Spiel), Ergebnisse für eine spätere Statistik
- [x] Tastenkürzel N und S (H folgt mit der Hilfe in Phase 8); Dialoge auf dem iPhone als Blatt von unten
- [x] Das Spiel wartet, solange Einstellungen, Spielstand oder eine Rückfrage offen sind

Tests:
- [x] Unit: unbekannte oder fehlerhafte gespeicherte Werte werden ignoriert
- [x] E2E: jede Einstellung; Sprache, Tempo und Stichzähler wirken sofort, Schwierigkeit ab dem nächsten Spiel
- [x] E2E: Neuladen in `CHOOSE`, `PLACE`, `CHOOSE_ROW`, `ROUND_DONE` und `GAME_OVER`; eine gespielte Karte bleibt gespielt
- [x] E2E: `localStorage` gesperrt oder mit unbrauchbarem Inhalt

### Phase 7 – Bots

- [x] `sim.js`: schneller Durchspieler ohne Zustandskopien, mit der Heuristik (ersetzt `heuristics.js` aus Phase 4)
- [x] `pimc.js`: unbekannte Karten verteilen, Kartenwahl über UCB (PRD 4.4)
- [x] Schwierigkeit in `config.js` (`SIMULATIONS`): 20 / 100 / 1000 Simulationen, gleich für alle drei Bots (PRD 4.3)
- [x] `bot-client.js`, `bot.worker.js` nach Augur: Worker mit Rückfall in den Seiten-Thread; die Bots rechnen, während der
      Mensch wählt
- [x] `tools/bot-eval.mjs`: Simulator, feste Seeds, Plätze rotiert, CSV
- [x] H1 und H2 gemessen, Ergebnis unter „Bot-Validierung“; die Startwerte bleiben
- [x] **Vorschau 3** nach `main` ausgeliefert
- [x] Vorschau 3 vom Nutzer geprüft: Layout und Tempo der Bots in Ordnung

Tests:
- [x] Unit: `sim.js` liefert in 1000 zufälligen Durchgängen dieselben Stiche wie `state.js`
- [x] Unit: verteilte Karten widersprechen nie dem Sichtbaren; gleicher Seed ergibt gleiche Entscheidung
- [x] Unit: die Entscheidung eines Bots bleibt gleich, egal welche Karte der Mensch gewählt hat
- [x] Unit: kurzer Simulatorlauf mit festem Seed, „Mittel“ vor einem Zufallsspieler
- [x] E2E: Spiel läuft mit Worker und mit blockiertem Worker, mit denselben Entscheidungen; ein Tipp vor den Bots zählt

### Phase 8 – Hilfe

- [x] `design/spielregeln.md` und `design/rules-en.md` in eigenen Worten
- [x] Regeltexte vom Nutzer durchgesehen (2026-12-25)
- [x] `js/rules-text.js`, erzeugt mit `npm run build:rules`; Hilfedialog mit kleinen Kartenbildern und vier Beispielen (Vorher,
      Gespielt, Nachher)
- [x] ?-Knopf in der Titelzeile und Taste H; Titel und ✕ aller Blätter bleiben beim Scrollen sichtbar

Tests:
- [x] Unit: erzeugte Datei aktuell; beide Sprachen haben dieselben Abschnitte und Beispiele; keine Begriffe der Referenz
- [x] Unit: jedes Beispiel wird mit `state.js` nachgerechnet, auch die genannten Stiche
- [x] E2E: Öffnen per Knopf und Taste H, Schließen, Sprache, Spiel wartet, Beispiele nebeneinander, ganzer Text erreichbar

### Phase 9 – Abschluss und Release 1.0

- [x] Offline-Betrieb: ganzes Spiel ohne Netz; Update über `VERSION`
- [x] Barrierefreiheit: axe in allen Layouts und Dialogen; eine Runde ganz mit der Tastatur, der Fokus geht zur nächsten Frage;
      Statuszeile als Ansage für Screenreader (`role="status"`)
- [x] Stichzähler in der Voreinstellung aus (Rückmeldung aus Vorschau 3)
- [x] Screenshot-Baselines für Tisch, Reihenwahl, volle Reihe, Einstellungen und Hilfe in allen Projekten, Bilder durchgesehen; Layout vom Nutzer auf
      iPad und iPhone abgenommen
- [x] README des Projekts und des Repos mit „Play“-Link, `CLAUDE.md` auf dem neuen Stand, Release 1.0
- Name nicht geprüft: bekannter Punkt für eine spätere kommerzielle Verwertung, kein Teil von Release 1.0 (PRD 8)

Tests:
- [x] E2E alle Projekte: volles Spiel offline, keine Netzwerkanfrage nach dem ersten Laden, axe ohne Verstöße

**Prüfliste echte Geräte** (iPhone 13 und iPad Air 4; vom Nutzer am 2026-12-25 mit Vorschau 3 geprüft, soweit abgehakt):

- [x] iPad-App: Titelzeile frei unter der Statusleiste (25 px)
- [x] Layout auf iPhone und iPad
- [x] Bots bei „Schwer“ ohne spürbare Verzögerung
- [x] Kein Zoomen bei schnellem Tippen; keine Textauswahl auf Karten (Version 5)
- [x] Flugmodus (automatisch und vom Nutzer am Gerät geprüft)

## Vorversuch Bots

Wegwerf-Prototyp [reference/bot-prototype.mjs](reference/bot-prototype.mjs), 2026-12-24, Grundspiel mit 4 Spielern, Plätze rotiert.
Er sollte nur klären, ob sich die Schwierigkeit allein über die Zahl der Simulationen (MC n) steuern lässt; der Nachweis selbst
folgt in Phase 7.

**Gemischter Tisch** (2000 Durchgänge): Je mehr Simulationen, desto weniger Stiche.

| Bot | MC 20 | MC 100 | MC 1000 | Zufall |
|---|---|---|---|---|
| mittlere Stiche je Durchgang | 12,3 | 9,9 | 8,4 | 17,6 |

**Drei gleiche Bots gegen einen festen Testspieler** (Heuristik ohne Simulation):

| Bots | Durchgänge | Testspieler | Bots im Mittel |
|---|---|---|---|
| Leicht (MC 20) | 2000 | 12,2 | 12,5 |
| Mittel (MC 100) | 2000 | 14,3 | 11,6 |
| Schwer (MC 1000) | 1200 | 17,0 | 10,7 |

- **Die Suchtiefe allein genügt.** „Leicht“ ist für den Testspieler ausgeglichen, „Schwer“ kostet ihn etwa 5 Stiche mehr je
  Durchgang. Wie stark ein Mensch im Vergleich zum Testspieler ist, ist offen; das zeigt Vorschau 3.
- Die Streuung ist groß (Standardabweichung etwa 7–9 Stiche je Durchgang), im einzelnen Durchgang bleibt der Unterschied oft
  unsichtbar.
- MC 3000 brachte gegenüber MC 300 keinen erkennbaren Gewinn (nur 150 Durchgänge, daher unsicher).
- **Rechenzeit** in Node auf dem Server: MC 1000 im Mittel 6 ms, höchstens 70 ms je Zug. Auf iPad und iPhone noch nicht gemessen.

## Bot-Validierung

Gemessen am 2026-12-24 mit `tools/bot-eval.mjs`, je 3000 Durchgänge mit 4 Spielern, Seeds ab 1000, Plätze rotiert. Angegeben sind
mittlere Stiche je Durchgang; Vergleiche gepaart (gleiche Karten), 99-%-Intervalle aus der Normalnäherung.

**H1 – gemischter Tisch: erfüllt.**

| Leicht | Mittel | Schwer | Zufall |
|---|---|---|---|
| 12,2 | 10,0 | 8,7 | 17,4 |

Leicht − Mittel: +2,2 (1,7 bis 2,7; p < 10⁻²⁴). Mittel − Schwer: +1,3 (0,8 bis 1,8; p < 10⁻¹⁰).

**H2 – fester Testspieler (Heuristik) gegen drei gleiche Bots: erfüllt.**

| Bots | Testspieler | Bots im Mittel |
|---|---|---|
| Leicht | 12,3 | 12,4 |
| Mittel | 14,7 | 11,5 |
| Schwer | 16,6 | 10,8 |

Mittel − Leicht: +2,4 (1,8 bis 2,9; p < 10⁻²⁷). Schwer − Mittel: +2,0 (1,4 bis 2,6; p < 10⁻¹⁹).

- Die Streuung je Durchgang ist groß (Standardabweichung etwa 7–9 Stiche): In einem einzelnen Durchgang entscheidet oft das
  Kartenglück, der Unterschied zeigt sich über ganze Spiele.
- Offen ist, wie stark ein Mensch im Vergleich zum Testspieler ist.
- Rechenzeit auf iPad Air 4 und iPhone 13: bei „Schwer“ keine spürbare Verzögerung (Nutzer, 2026-12-25; nicht gemessen).
- **Erneut messen** nach jeder Änderung an `sim.js`, `pimc.js` oder `SIMULATIONS`:
  `npm run bot-eval -- --bots easy,medium,hard,random --rounds 3000 --seed 1000` und
  `npm run bot-eval -- --bots estimate,hard,hard,hard --rounds 3000 --seed 1000` (ebenso mit `medium` und `easy`).

## Akzeptanzkriterien und Tests

| PRD 10 | Phase | Nachweis |
|---|---|---|
| Volles Spiel offline auf allen Geräten | 4, 9 | volles Spiel in E2E, Offline-Spec, Prüfliste |
| Regeln, Beispiele, Kartentabelle | 2 | Unit |
| Karten vollständig, Reihen gültig | 2 | 1000 zufällige Partien |
| Bot-Sicht ohne verdeckte Karten | 4, 7 | Unit |
| H1, H2 (Schwierigkeit) | 7 | „Bot-Validierung“ |
| Neuladen in jeder Phase | 2, 6 | Unit nach jeder Aktion, E2E je Phase |
| 10 Handkarten auf 390 × 664 und 750 × 342 | 4 | `assertLayout` |
| axe, keine Netzwerkanfragen | 9 | E2E |

## Risiken

- **Statusleiste der iPad-App:** Die 25 px stammen aus Augur und lassen sich nur am Gerät prüfen; der Test setzt den Abstand von Hand.
- **Safari auf dem Gerät weicht von WebKit unter Linux ab** (Safe Areas, Browserleisten, Container-Einheiten). Darum schon in Phase 4 eine
  Vorschau auf echten Geräten.
- **iPhone 13 quer in Safari** hat nur 342 px Höhe, der knappste Fall. Reicht der Platz nicht, werden zuerst Abstände und
  Kopfzeile kleiner, nicht die Zahlen.
- **Animation und Zustand laufen auseinander** (Überspringen, Drehen, Neuladen). Gegenmittel: Der Zustand ist immer voraus, die Ansicht
  lässt sich jederzeit vollständig aus ihm zeichnen.
- **Bot-Worker offline:** In Playwright-WebKit lud der Modul-Worker in Augur offline nicht; der Rückfall rechnet im
  Seiten-Thread. Bei den kurzen Rechenzeiten hier voraussichtlich unkritisch, auf dem Gerät prüfen.
- **Tempo:** Zu langsam wirkt zäh, zu schnell unverständlich. Die Zeiten sind Daten und werden nach Vorschau 2 angepasst.

## Nach dem Release

Änderungswünsche nach Release 1.0 kommen hierher (abgehakt, wenn erledigt) und, wo sich das Verhalten ändert, in die PRD.

- [x] Version 5: Schnelles Tippen auf die Karten spielt nicht mehr mehrere Runden nacheinander. Die Handkarten sind gesperrt, bis die
      Runde ausgeführt ist; überspringen lässt sie sich nur mit einem Tipp neben die Handkarten (PRD: Ablauf einer Runde).
