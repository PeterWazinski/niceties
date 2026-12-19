# Lizard – Product Requirements Document

Status: **Entwurf 2 – zum Review** · 2026-12-19 (Entscheidungen F2, F7, F11, F12 eingearbeitet) · Arbeitstitel „Lizard“ (Name noch offen, siehe 9.1)

Lizard ist ein Stichspiel mit Vorhersage für den Browser: ein Mensch gegen drei Bots. Es ist
ein Re-Engineering der Python-App [PeterWazinski/Wizard](https://github.com/PeterWazinski/Wizard)
(Arcade-Desktop-Version und NiceGUI-Web-Version, deployt auf <https://wizard-zyxj.onrender.com/>). Die
neue Version läuft ohne Server: statisches HTML, CSS und ES-Module, offline-fähig, installierbar als
Homescreen-App auf dem iPad.

Grundlage dieses Entwurfs:

- Lektüre des Python-Codes (Commit `3f34050`): `engine/`, `bots/`, `arcade_ui/` (Ablaufsteuerung),
  `web_app/` (Dialoge, i18n, Settings), `docs/`. Der Code wurde nicht ausgeführt.
- Die deployte Web-App, angesehen im Browser bei 1194 × 834 px (iPad-Querformat). Die Bedienung
  (Ansage abschicken, Einstellungen öffnen) reagierte im verwendeten Cloud-Browser nicht. Deshalb gibt
  es nur Bilder vom Spieltisch und vom Ansagedialog (Ordner `reference/`).
- Referenzregel: AMIGO, *Wizard*, Art.-Nr. 02454, Version 1.0
  ([PDF](https://blog.amigo-spiele.de/content/ap/rule/02454-DE-AmigoRule.pdf)).

Die Implementierung folgt den Arbeitsregeln des Repos ([../../CLAUDE.md](../../CLAUDE.md)): Phasen in
einer späteren `design/implementation.md`, Test-Gate pro Phase, Commit nach grünen Tests.

---

## 1. Ziele und Nicht-Ziele

**Ziele**

- Ein Spiel so regelkonform wie möglich nach der Referenzregel. Verbreitete Hausregeln lassen sich in den
  Einstellungen einschalten.
- Abwechslungsreiche Gegner: Bots mit unterschiedlichen Fähigkeiten, die sich per Konfiguration
  einstellen lassen, auch so schwach, dass Einsteiger eine Chance haben.
- Läuft vollständig im Browser, nach dem ersten Laden offline; installierbar auf dem iPad-Homescreen.
- Optimiert für iPad im Querformat und Laptop-Browser mit Full HD.
- Zwei Sprachen (Englisch, Deutsch), drei Farbthemen.

**Nicht-Ziele**

- Kein Mehrspieler-Modus über das Netz, keine Konten, kein Server, keine Bestenlisten im Netz.
- Keine Werbung, kein Tracking, keine Netzwerkanfragen nach dem ersten Laden (Repo-Regel).
- Keine Erweiterung „Das Schwarze Auge“ (Sonderkarte aus der Referenzregel).
- Kein iPhone-Layout in Phase 1 (optional später, siehe 10).

## 2. Nutzer und Plattformen

| Punkt | Festlegung |
|---|---|
| Spieler | fest 4: eine Person gegen 3 Bots (Entscheidung 2026-12-19) |
| Geräte Phase 1 | iPad (10–11", Querformat, Safari bzw. Homescreen-App); Laptop/Desktop mit 1920 × 1080 (Chrome, Edge, Firefox, Safari) |
| Eingabe | Touch zuerst (Tippen); Maus; Tastenkürzel am Desktop (N = neues Spiel, S = Einstellungen, wie im Original) |
| Netz | nur beim ersten Laden |
| Entwicklung | Konzeption auf dem iPad, Implementierung auf einem Windows-Laptop |

## 3. Spielregeln

Referenz ist die AMIGO-Regel 02454. Spalte „Lizard“ nennt die Voreinstellung; „Einstellung“ heißt: in den
Einstellungen umschaltbar.

### 3.1 Überblick: Referenz, bisherige App, Lizard

| Regelpunkt | Referenzregel (AMIGO 02454) | Bisherige Wizard-App | Lizard |
|---|---|---|---|
| Kartensatz | 52 Zahlenkarten 1–13 in vier Farben (Gelb, Rot, Grün, Blau), 4 Zauberer, 4 Narren | französisches Blatt 2–A (♣♦♥♠), 4 Zauberer, 4 Narren | französisches Blatt 2–A, 4 Zauberer, 4 Narren (siehe 5.4 und Frage F1) |
| Rundenzahl | 3 Spieler 20, 4 Spieler 15, 5 Spieler 12, 6 Spieler 10 | einstellbar 3/10/15, Standard 10 bei 4 Spielern | Einstellung 3 / 10 / 15 Runden, Standard 15 |
| Austeilen | Runde n: n Karten je Spieler; Geber wechselt im Uhrzeigersinn | wie Referenz; erster Geber zufällig | wie Referenz |
| Trumpf | oberste Restkarte: Zahlenkarte → ihre Farbe; Narr → kein Trumpf; letzte Runde → kein Trumpf | letzte Runde des Spiels immer ohne Trumpf, auch bei 3 oder 10 Runden | wie bisher: die letzte Runde des Spiels ist immer ohne Trumpf, auch bei 3 oder 10 Runden (Entscheidung F12); bei 15 Runden deckt sich das mit der Referenz |
| Zauberer als Trumpfkarte | Geber sieht seine Karten an und bestimmt die Trumpffarbe | Trumpf = häufigste Farbe in der Hand des Gebers, automatisch, auch beim Menschen | Geber bestimmt; ist der Mensch Geber, wählt er in einem Dialog (3.3) |
| Ansage | links vom Geber beginnend reihum; keine Einschränkung | letzter Bieter darf die Summe nicht auf die Stichzahl bringen | Einstellung „Geberregel“ (3.4) |
| Erster Stich | Spieler links vom Geber spielt aus | wie Referenz | wie Referenz |
| Bedienen | Farbe der ersten Zahlenkarte bedienen, wenn möglich; Zauberer und Narr immer erlaubt | wie Referenz | wie Referenz |
| Narr zuerst | Bedienfarbe setzt die erste Zahlenkarte; folgt zuerst ein Zauberer, ist der Stich frei | wie Referenz (Zahlenkarte); nach Zauberer siehe nächste Zeile | wie Referenz |
| Zauberer zuerst | alle weiteren Karten frei, der Stich geht an den ersten Zauberer | die erste Zahlenkarte nach dem Zauberer setzt trotzdem die Bedienfarbe | Einstellung „Zauberer zuerst“ (3.5) |
| Stichgewinn | erster Zauberer; sonst höchster Trumpf; sonst höchste Karte der ausgespielten Farbe; nur Narren → erster Narr | wie Referenz | wie Referenz |
| Wertung | richtig: 20 + 10 je Stich; falsch: −10 je Stich Abweichung | wie Referenz | wie Referenz |
| Spielende | meiste Punkte; Gleichstand teilt den Sieg | Rangliste mit geteilten Plätzen | wie Referenz |
| Erste Runde | keine Sonderregel in 02454 | normale Runde | Einstellung „Stirnrunde“ (3.6), wenn der Aufwand passt |

### 3.2 Kartensatz und Rangfolge

60 Karten: 4 Farben × 13 Werte, 4 Zauberer, 4 Narren. Zauberer und Narren gehören spielerisch zu keiner
Farbe. Im Code bekommt **jede Karte eine eindeutige ID 0–59**, auch jeder Zauberer und jeder Narr. Das
behebt einen Fehler der bisherigen App, in der die vier Zauberer (und die vier Narren) als gleiche Objekte
galten (siehe 4.4).

### 3.3 Trumpfwahl nach aufgedecktem Zauberer

- **Bot als Geber:** wählt die Farbe, in der er die meisten Karten hat. Bei Gleichstand gewinnt die Farbe
  mit der höheren Summe der Kartenwerte, dann eine feste Reihenfolge. Stärkere Profile dürfen eine
  bessere Bewertung nutzen (4.2).
- **Mensch als Geber:** Ein Dialog zeigt die eigene Hand und vier Schaltflächen (je Farbe ein Symbol).
  Erst nach der Wahl beginnt die Ansage. Kein Abbrechen, keine Zeitbegrenzung.
- Die Anzeige „Trumpf“ zeigt den Zauberer und daneben die gewählte Farbe.

**Aufwand (Einschätzung):** gering. Benötigt werden ein Dialog nach dem Muster des Ansagedialogs, ein
zusätzlicher Zustand `CHOOSING_TRUMP` in der Ablaufsteuerung und ein bis zwei E2E-Tests mit einem Seed,
bei dem ein Zauberer aufgedeckt wird. Etwa 2–4 Stunden. Das bisherige Vorgehen (automatische Wahl) ist
damit nicht mehr nötig. Die Alternative „zweite zufällige Karte bestimmt den Trumpf“ ist nicht Teil der
Referenzregel; sie wird nur umgesetzt, wenn gewünscht (Frage F3).

### 3.4 Ansage und Geberregel

- Reihenfolge: links vom Geber beginnend im Uhrzeigersinn; der Geber sagt zuletzt an.
- Erlaubt sind 0 bis n Stiche (n = Kartenzahl der Runde).
- **Einstellung „Geberregel“** (betrifft nur den letzten Bieter):
  - *Aus (Referenzregel):* keine Einschränkung.
  - *An (verbreitete Hausregel):* Der letzte Bieter darf keine Zahl ansagen, durch die die Summe aller
    Ansagen genau der Stichzahl entspricht. Der verbotene Wert ist in der Auswahl nicht wählbar und mit
    kurzem Hinweis gekennzeichnet.
- Die Voreinstellung ist offen (Frage F4). Der Entwurf geht von **An** aus, wie in der bisherigen App.
- Der Ansagedialog zeigt die bisherigen Ansagen, die eigene Position in der Reihenfolge und die Summe.

### 3.5 Ausspielen und Bedienen

- Wer am Zug ist, sieht nur die erlaubten Karten hervorgehoben; nicht erlaubte Karten sind gedimmt. Ein
  Tipp auf eine nicht erlaubte Karte zeigt einen kurzen Hinweis („Farbe bedienen“).
- **Einstellung „Zauberer zuerst“:**
  - *Frei (Referenzregel, Voreinstellung):* Nach einem Zauberer als erster Karte (auch nach führenden
    Narren) sind alle weiteren Karten frei.
  - *Nächste Farbkarte bestimmt (Hausregel):* Die erste Zahlenkarte nach dem Zauberer setzt die
    Bedienfarbe für die folgenden Spieler. Der Stich geht trotzdem an den Zauberer.
- „Narr zuerst“ gilt immer wie in der Referenz.
- Die Anzeige „Angespielte Farbe“ zeigt die aktuelle Bedienfarbe oder „frei“.

### 3.6 Erste Runde als „Stirnrunde“ (Variante)

Die Referenzregel 02454 enthält **keine** Sonderregel für die erste Runde. Die beschriebene Variante (jeder
sieht die Karten der anderen, aber nicht die eigene, und sagt dann an) ist eine verbreitete Zusatzregel.
Lizard bietet sie als **Einstellung „Stirnrunde“** an, Voreinstellung *aus*.

Ablauf bei *an*: In Runde 1 liegt die eigene Karte verdeckt; die Karten der Bots liegen offen an ihren
Plätzen. Nach allen Ansagen wird die eigene Karte aufgedeckt und der Stich normal gespielt (bei einer
Karte gibt es keine Wahl).

**Aufwand (Einschätzung):** mittel-gering, etwa ein halber bis ein Tag:

- UI: offene Karten an den Bot-Plätzen anzeigen (die Plätze haben dafür schon Raum), eigene Karte
  verdeckt; ein Rückseiten-Motiv wird ohnehin gebraucht.
- Bots: Sie sehen fremde Karten, aber nicht die eigene. Ansage per Simulation: eigene Karte zufällig aus den
  unbekannten Karten ziehen, den Stich mit den sichtbaren Karten auswerten, Gewinnwahrscheinlichkeit
  schätzen, ab 50 % „1“ ansagen. Das passt in das Bot-Modell von 4.2.
- Tests: Unit-Tests für die Bot-Ansage, ein E2E-Test für die Anzeige.

Fallback, falls der Aufwand in der Planung zu groß wird: Runde 1 wie jede andere Runde (bisheriges
Verhalten).

### 3.7 Wertung und Spielende

Wie Referenz (3.1). Nach jeder Runde ein Dialog mit Ansage, Stichen und Punkten aller Spieler; nach der
letzten Runde ein Spielende-Dialog mit Rangliste (gleiche Punkte = gleicher Platz) und den Schaltflächen
„Neues Spiel“ und „Ende“.

### 3.8 Einstellungen (Übersicht)

| Einstellung | Werte | Voreinstellung |
|---|---|---|
| Rundenzahl | 3 / 10 / 15 (3 dient v. a. manuellen Tests des Spielendes) | 15 |
| Bots | je Platz (links, oben, rechts) ein Profil (4.3) | gemischt, z. B. Mittel/Stark/Experte |
| Geberregel | an / aus | an (F4) |
| Zauberer zuerst | frei / nächste Farbkarte bestimmt | frei |
| Stirnrunde | an / aus | aus |
| Bot-Tempo | langsam / normal / schnell (Pause zwischen Bot-Zügen) | normal (ca. 1 s wie bisher) |
| Farbthema | Navy / Dunkelgrün / Grün | Navy |
| Sprache | Deutsch / English | Gerätesprache |

Regeländerungen gelten ab dem nächsten Spiel; Thema, Sprache und Tempo sofort.

## 4. Bots

### 4.1 Ziel

Gegner sollen verschieden spielen, damit Partien abwechslungsreich sind, und ihre Stärke soll sich ohne
Code-Änderung einstellen lassen, bis hin zu einem Profil, gegen das Einsteiger realistisch gewinnen.

### 4.2 Fähigkeitsmodell

Ein Bot-Profil ist ein reines Datenobjekt (JSON-artig, in `js/config.js` bzw. `js/bots/profiles.js`). Die
Stärke ergibt sich aus wenigen, voneinander unabhängigen Stellschrauben:

| Parameter | Wirkung | Spanne |
|---|---|---|
| `bid.method` | `heuristic` (Handbewertung wie bisher) oder `simulate` (Ansage per Monte-Carlo über mögliche Hände der Gegner) | – |
| `bid.bias`, `bid.noise` | systematische und zufällige Abweichung der Ansage | z. B. −0,5…+0,5 / 0…1 |
| `play.method` | `heuristic` oder `montecarlo` | – |
| `play.rollouts` | Simulationen pro Zug (**Anzahl, nicht Millisekunden**, damit die Stärke auf iPad und Laptop gleich ist) | 0…5000 |
| `play.exploration` | UCB-Konstante | 0,7…2,0 |
| `play.inference` | Nutzung von Wissen über Gegnerhände: `none`, `voids` (Fehlfarben aus nicht bedienten Stichen), `voids+bids` | – |
| `play.mistakeRate` | Anteil der Züge, in denen der Bot statt des besten einen zufälligen erlaubten Zug spielt | 0…0,3 |
| `play.style` | Ausrichtung der Heuristik: vorsichtig / ausgewogen / angriffslustig | – |
| `trump.method` | Trumpfwahl als Geber: `count` oder `evaluate` | – |

Die Suche läuft in einem Web Worker; die Oberfläche bleibt bedienbar. Eine Obergrenze in Millisekunden
schützt nur vor Ausreißern auf langsamen Geräten.

### 4.3 Profile (Vorschlag)

| Profil | Ansage | Spiel | Gedacht für |
|---|---|---|---|
| Einsteiger | Heuristik, hohes Rauschen | Heuristik, `mistakeRate` 0,25 | neue Spieler, Kinder |
| Leicht | Heuristik | Heuristik, `mistakeRate` 0,1 | Gelegenheitsspieler |
| Mittel | Heuristik | Monte-Carlo, 300 Rollouts, ohne Inferenz | Standard |
| Stark | Simulation | Monte-Carlo, 1500 Rollouts, Fehlfarben | geübte Spieler |
| Experte | Simulation | Monte-Carlo, 4000 Rollouts, Fehlfarben + Ansagen | Herausforderung |
| Vorsichtig / Angriffslustig | wie Mittel/Stark, mit Stil und `bid.bias` | | Abwechslung |

Zusätzlich ein **globaler Schalter „Bot-Stärke“** (Einsteiger … Experte), der alle Bots auf einmal setzt.
Damit kann ein Anfänger die Bots schwach stellen, ohne Profile einzeln zu wählen. (Annahme: „Bots auf
stumm stellen“ in der Anforderung meint „schwach stellen“; siehe Frage F8.)

Die Bot-Namen am Tisch zeigen das Profil kurz an, wie bisher (z. B. „Bot 2 (Stark)“).

### 4.4 Übernahme aus dem Python-Code und Korrekturen

Der Port baut die Logik aus `bots/` nach und korrigiert dabei bekannte Schwächen (Details:
[Analyse-Dokument](https://claude.ai/artifact/1LqVdvPD8th6teQ3xM8TCd), privat):

1. Eindeutige Karten-IDs. Bisher entfernte die Determinisierung alle vier Zauberer bzw. Narren aus dem
   Pool, sobald der Bot einen davon hielt oder sah.
2. Fehlfarben- und Ansage-Inferenz tatsächlich nutzen (bisher konfiguriert, aber nicht verdrahtet).
3. Suchtiefe: Der bisherige Baum blieb faktisch eine Ebene tief (UCB über die eigenen Karten plus
   Rollouts). Das genügt als Basis und wird zunächst so übernommen; tiefere Suche ist eine spätere Option.
4. Belohnung: wahlweise binär (Ansage getroffen) wie bisher oder punktebasiert.
5. Rundenende über die Anzahl gespielter Stiche, nicht über den bisherigen fehlerhaften Vergleich.
6. Alle Zufallszahlen über einen geseedeten Zufallsgenerator (auch die Ansage-Risikokomponente, bisher
   ungeseedet), damit Tests reproduzierbar sind.

**Messbarkeit:** Ein Node-Skript lässt Bots gegeneinander spielen (Vorlage: `scripts/evaluate_bots.py`)
und gibt Trefferquote der Ansagen und Durchschnittspunkte je Profil aus. Damit lässt sich prüfen, dass die
Profile tatsächlich gestaffelt sind.

## 5. Bedienoberfläche

### 5.1 Elemente des Spieltischs (übernommen)

Nach den Screenshots der bisherigen Apps (`reference/`, sowie
[docs/golden_arcade](https://github.com/PeterWazinski/Wizard/tree/main/docs/golden_arcade)):

- Titelzeile mit Symbolen rechts: Stichübersicht (Verlauf), Sprache, Regeln, Einstellungen.
- Links oben: Rundenzähler („Runde 3/15“), Statuszeile („Du bist dran“), darunter Trumpfkarte und
  angespielte Farbe.
- Mitte: Spieltisch mit dem Stich in der Mitte, die drei Bots links, oben und rechts, der Mensch unten
  mit seiner Hand.
- Je Spieler eine Reihe Kästchen für die angesagten Stiche: Haken für gewonnene Stiche, rotes Kreuz für
  Stiche über der Ansage.
- Rechts oben: Punktetabelle je Runde; die laufende Runde hervorgehoben.
- Dialoge: Ansage, Trumpfwahl (neu), Rundenende (im oberen Bereich, damit der letzte Stich sichtbar
  bleibt), Spielende, Einstellungen, Regeln, Stichübersicht, „Spiel läuft – fortsetzen oder neu?“.

### 5.2 Layout

- **iPad Querformat** (Bezugsgröße 1180 × 820 und 1194 × 834 CSS-Pixel, Safari und Homescreen-App mit
  Sicherheitsabständen) und **Full HD im Browser** (ca. 1920 × 950 sichtbare Fläche) sind Pflicht.
- Das Layout skaliert flüssig zwischen diesen Größen (CSS Grid, Größen in Abhängigkeit von der Höhe), nicht
  als fest skalierte Leinwand wie bisher (1200 × 800).
- Die Hand des Menschen passt bis 15 Karten (letzte Runde) in eine Reihe; die Karten überlappen bei
  Bedarf.
- Hochformat auf dem iPad: spielbar, aber nicht optimiert (Hinweis „Gerät drehen“ ist ausreichend).
- Redesign: gleiche Anordnung wie bisher, aber aufgeräumter (Spieltisch als Fläche statt einzelner Kästen,
  klarere Hervorhebung des Spielers am Zug, Animation des Kartenwegs in den Stich und zum Gewinner).

### 5.3 Farbthemen

Drei Themen aus der bisherigen App (`arcade_ui/color_constants.py`), umgesetzt als CSS-Variablen:

| Thema | Hintergrund | Tisch/Hand | Dialog | Hervorhebung | Text |
|---|---|---|---|---|---|
| Navy (Standard) | `#0A2846` | `#2B5275` | `#0C2F52` | `#EAC55F` | `#F0EAD6` |
| Dunkelgrün | `#1F5D48` | `#253F37` | `#183F34` | `#EAC55F` | `#F0EAD6` |
| Grün | `#33A155` | Dark Olive Green, transparent | `#258944` | Gelb | Weiß |

Akzentfarben der Web-App: Bestätigen `#1BA674`, Schließen/Weiter `#2D7DFF`. Kontraste werden im Redesign
nach WCAG AA geprüft (axe-core wie bei Sudoku).

### 5.4 Kartengestaltung

- **Alle Karten sind eigene SVG-Grafiken** (Entscheidung F7), per JavaScript aus Daten erzeugt, nichts
  abgezeichnet. Zahlenkarten: französisches Blatt, Index oben links/unten rechts, große Farbsymbole.
  Bildkarten (B/D/K bzw. J/Q/K) schlicht: großer Buchstabe, Farbsymbol, einfaches Motiv. Schrift:
  Systemschrift oder eine Schrift unter SIL Open Font License.
- **Zauberer und Narren:** Laut Materialliste der Referenzausgabe gibt es die Narren je einmal in Gelb,
  Rot, Grün und Blau; für die Zauberer ist das wahrscheinlich ebenso, aus dem PDF-Text aber nicht
  eindeutig zu lesen. Lizard übernimmt die Idee: Jede der vier Zauberer- und Narrenkarten trägt die Farbe bzw. das
  Symbol einer der vier Farben, rein als Gestaltung. Großer Buchstabe in der Mitte und in den Ecken:
  **Z / N** im deutschen, **W / J** im englischen Spiel. Neu gezeichnet als SVG.
- Kartenrückseite: eigenes Motiv (für den verdeckten Stapel und die Stirnrunde).
- Optional: vierfarbiges französisches Blatt (♠ schwarz, ♥ rot, ♦ blau, ♣ grün) zur besseren
  Unterscheidung auf dem iPad (Frage F1).

### 5.5 Sprache

Alle Texte in Englisch und Deutsch in einem Modul (`i18n.js`, wie Sudoku); Startsprache = Gerätesprache,
umschaltbar. Basis ist der Katalog aus `web_app/i18n.py`. Der Regeltext im Hilfe-Dialog wird in eigenen
Worten geschrieben, nicht aus der AMIGO-Anleitung übernommen.

## 6. Persistenz

- Einstellungen und das laufende Spiel werden nach jedem Zug in `localStorage` gespeichert (Schlüssel mit
  Präfix `lizard.`). Beim Öffnen: „Spiel läuft – fortsetzen oder neu?“.
- Gespeichert wird der vollständige Spielzustand einschließlich Seed, damit ein fortgesetztes Spiel gleich
  weiterläuft.
- Optional: Statistik lokal (Spiele, Siege, Trefferquote der Ansagen) – offen (Frage F9).

## 7. Technische Anforderungen

- **Sprache:** ES-Module, JSDoc-Typen, Prüfung mit `tsc --noEmit` und `checkJs` + `strict` über eine
  `jsconfig.json`; Domänentypen in `js/types.d.ts`, eingebunden per `@import`. Kein Build-Schritt, kein
  Framework (Repo-Regel).
- **Struktur** (an Sudoku angelehnt):
  - reine Logik ohne DOM: `cards.js`, `rules.js`, `scoring.js`, `state.js` (Zustandsmaschine des Ablaufs),
    `rng.js`, `bots/heuristics.js`, `bots/montecarlo.js`, `bots/profiles.js`, `config.js`, `i18n.js`;
  - DOM: `view.js`, `controller.js`, `dialogs.js`, `settings.js`, `storage.js`, `main.js`;
  - Worker: `bots/bot.worker.js` + `bots/bot-client.js`;
  - `css/base.css` (Layout), `css/themes.css` (drei Themen), `cards/` (SVG), `sw.js`,
    `manifest.webmanifest`, `icons/`.
- **PWA:** Manifest mit `display: standalone`, Icons 192/512 und maskable, `apple-touch-icon`; Service
  Worker mit Precache aller Dateien und `VERSION`-Konstante wie Sudoku.
- **Zufall:** ein seedbarer Generator für Mischen und Bots; `?seed=` in der URL für Tests.
- **Tests:** Unit-Tests mit `node --test` (Regeln, Wertung, Bots, Zustandsmaschine; Regeltests nach dem
  Vorbild von `tests/core` der Python-App); E2E mit Playwright auf den vier Repo-Projekten, zusätzlich ein
  Desktop-Projekt mit 1920 × 1080. Bot-Benchmark als Skript, nicht im Test-Gate.
- **Hosting:** GitHub Pages unter `https://peterwazinski.github.io/niceties/lizard/`.
- **Leistung:** Ein Bot-Zug der stärksten Stufe dauert auf einem iPad (A14 oder neuer) höchstens etwa
  1 Sekunde; die Oberfläche reagiert während der Berechnung.

## 8. Übernahme und Verzicht

| Aus der Python-App | Lizard |
|---|---|
| `engine/` (Karten, Regeln, Wertung) | portiert, mit Korrekturen aus 3 und 4.4 |
| `bots/` | portiert und erweitert (4) |
| Ablaufsteuerung (`sync_controller`, `phase_orchestrator`, `round_manager`, `trick_manager`) | als Zustandsmaschine in `state.js`/`controller.js` neu |
| i18n-Katalog | übernommen und ergänzt |
| Farbthemen | übernommen (5.3) |
| WebSocket-, Session-, Logging-Schicht, NiceGUI, Arcade, PyInstaller, Render-Deployment | entfällt |
| Kartengrafiken | ersetzt oder geprüft (9.2) |

## 9. Rechtliches (keine Rechtsberatung)

### 9.1 Name

- **„Lizard“ ist nicht zu empfehlen.** Es gibt bereits ein Online-Kartenspiel mit diesem Namen, das genau
  dieses Spielprinzip hat (Stiche vorhersagen, bis 6 Spieler, Sonderkarten), vorgestellt im Januar 2021
  auf [Product Hunt](https://www.producthunt.com/products/lizard). Ob es noch betrieben wird oder eine Marke
  eingetragen ist, wurde nicht geprüft.
- **„Blizzard“ ist nicht zu empfehlen**, weil Blizzard Entertainment eine sehr bekannte Spielemarke ist (Allgemeinwissen,
  für diesen Entwurf nicht recherchiert).
- Empfehlung: einen eigenen Namen wählen, der weder an „Wizard“ anklingt noch im Spielebereich belegt ist,
  und ihn vor der Veröffentlichung in DPMAregister, EUIPO/TMview und mit einer Websuche prüfen. Für ein
  nicht kommerzielles Hobbyprojekt auf GitHub Pages ist das Risiko geringer, aber nicht null (Frage F6).

### 9.2 Kartengrafiken

- Die PNG-Karten der Python-App stammen nach Dateinamen und Aussehen sehr wahrscheinlich aus dem Satz
  **„Vector Playing Cards“ von Byron Knoll**. Auf
  [OpenGameArt](https://opengameart.org/content/playing-cards-vector-png) ist er als CC0 eingestellt;
  Knoll hat ihn laut seinem Blog gemeinfrei gemacht (zitiert z. B. im R-Paket RVideoPoker).
- Vorbehalte aus der Diskussion auf OpenGameArt: Die Bildkarten seien nach Bicycle-Karten des späten
  19. Jahrhunderts gezeichnet (vermutlich gemeinfrei). Das verzierte Pik-Ass stamme von einer anderen
  Urheberin, ohne Nachweis der Gemeinfreiheit. Das `ace_of_spades.png` der Python-App zeigt genau so ein
  verziertes Pik.
- Entscheidung: Alle Karten werden als eigene SVGs gestaltet (5.4); die PNGs werden nicht übernommen.

### 9.3 Regeltext und Gestaltung

Spielregeln als solche sind nicht urheberrechtlich geschützt, der Text der Anleitung und die Illustrationen
aber schon. Lizard formuliert die Regeln selbst, nutzt keine AMIGO-Grafiken und keine Begriffe wie
„Block des Schicksals“.

## 10. Phase 2 (optional, ohne Priorität)

- iPhone-Layout (Hochformat).
- Tiefere Suche oder Ansage per Suche für die stärksten Bots.
- Lokale Statistik.

## 11. Akzeptanzkriterien (Zusammenfassung)

- Ein volles Spiel (4 Spieler, 15 Runden) läuft offline von Anfang bis Ende, auf iPad (Homescreen-App)
  und Desktop.
- Alle Regeln aus 3 sind als Unit-Tests abgedeckt, jede Einstellung aus 3.8 mit mindestens einem Test in
  beiden Stellungen.
- Ein aufgedeckter Zauberer mit dem Menschen als Geber öffnet die Trumpfwahl.
- Der Bot-Benchmark zeigt, dass die Profile nach Durchschnittspunkten in der vorgesehenen Reihenfolge
  liegen.
- Sprache, Thema und laufendes Spiel bleiben nach Neustart der App erhalten.
- Keine Netzwerkanfrage nach dem ersten Laden; keine Grafiken unklarer Herkunft im Repo.

## 12. Offene Fragen

| Nr. | Frage | Vorschlag im Entwurf |
|---|---|---|
| F1 | Französisches Blatt (2–A, ♣♦♥♠) behalten, ein vierfarbiges französisches Blatt verwenden oder wie das Original vier Farben mit 1–13? | französisch, optional vierfarbig |
| F2 | ~~Rundenzahl~~ – entschieden: einstellbar 3 / 10 / 15 (13) | – |
| F3 | Trumpfwahl durch den Menschen per Dialog (3.3) statt „zweite zufällige Karte“? | Dialog |
| F4 | Geberregel: Voreinstellung an (wie bisher) oder aus (Referenz)? Die Anforderung lässt beides zu. | an |
| F5 | Stirnrunde: im ersten Release oder als Fallback zuerst ohne? | im ersten Release, Voreinstellung aus |
| F6 | Name: Vorschläge oder Kriterien? Soll ich Kandidaten prüfen? | neuer Name statt Lizard/Blizzard |
| F7 | ~~Kartengrafiken~~ – entschieden: eigene SVGs (13) | – |
| F8 | „Bots auf stumm stellen“ = Bots schwach stellen? Oder sollen Bots stumm (ohne Statustexte/Animation) spielen? | schwach stellen (globaler Schalter) |
| F9 | Lokale Statistik gewünscht? | Phase 2 |
| F10 | Sprache dieser Planungsdokumente: Deutsch (wie dieser Entwurf) oder Englisch wie die übrigen Projekte im Repo? | Deutsch |
| F12 | ~~Trumpf in der letzten Runde eines kurzen Spiels~~ – entschieden: ohne Trumpf (13) | – |
| F11 | ~~Spielerzahl~~ – entschieden: fest 4 (Mensch + 3 Bots) | – |

## 13. Entscheidungen

| Datum | Frage | Entscheidung |
|---|---|---|
| 2026-12-19 | F7 Kartengrafiken | Alle 60 Karten als eigene SVG-Grafiken, per JavaScript aus Daten erzeugt; nichts abgezeichnet; Bildkarten schlicht gestaltet; Zauberer/Narren ohne Anlehnung an die AMIGO-Illustrationen |
| 2026-12-19 | F11 Spielerzahl | Fest 4 Spieler: ein Mensch, drei Bots |
| 2026-12-19 | F12 Letzte Runde | Die letzte Runde des Spiels ist immer ohne Trumpf, auch bei 3 oder 10 Runden, damit sich das Spielende samt trumpfloser Runde in kurzen Spielen testen lässt |
| 2026-12-19 | F2 Rundenzahl | Einstellbar 3 / 10 / 15 wie bisher; 3 Runden erlauben schnelle manuelle Tests des Spielendes; Standard 15 (Annahme) |

## 14. Quellen

- AMIGO Spiel + Freizeit: *Wizard*, Spielregel Art.-Nr. 02454, Version 1.0 (© 1996–2024),
  <https://blog.amigo-spiele.de/content/ap/rule/02454-DE-AmigoRule.pdf>, gelesen am 2026-12-19.
- Board Game Arena: Spielhilfe Wizard (deutsch), <https://de.boardgamearena.com/doc/Gamehelpwizard>
  (Farben/Völker der Karten).
- OpenGameArt: „Playing Cards (Vector & PNG)“, Autor Byron Knoll, CC0, mit Kommentaren,
  <https://opengameart.org/content/playing-cards-vector-png>.
- R-Paket RVideoPoker, Beschreibung zur Herkunft der Karten, <https://www.r-pkg.org/pkg/RVideoPoker>.
- Product Hunt: „Lizard – Online card game for up to 6 players“,
  <https://www.producthunt.com/products/lizard>.
- Python-App PeterWazinski/Wizard, Commit 3f34050, und die deployte Version
  <https://wizard-zyxj.onrender.com/> (angesehen am 2026-12-19).
