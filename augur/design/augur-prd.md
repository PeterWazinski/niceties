# Augur – Product Requirements Document

Stand: **Release 1.2** (Version 9) · 2027-01-01 · ausgeliefert unter <https://peterwazinski.github.io/niceties/augur/>

Augur ist ein Stichspiel mit Vorhersage für den Browser: ein Mensch gegen drei Bots. Statisches HTML, CSS und
ES-Module ohne Server, offline-fähig, installierbar als Homescreen-App. Entstanden als Re-Engineering der
Python-App [PeterWazinski/Wizard](https://github.com/PeterWazinski/Wizard). Referenzregel: AMIGO, *Wizard*,
Art.-Nr. 02454.

Dieses Dokument beschreibt den **aktuellen Soll-Stand** und die geplante Weiterentwicklung. Frühere
Entwürfe und Entscheidungswege stehen in der Git-Historie. Umsetzung und Stand: [implementation.md](implementation.md).

---

## 1. Ziele und Nicht-Ziele

**Ziele**

- Möglichst regelkonform nach der Referenzregel; verbreitete Hausregeln per Einstellung.
- Abwechslungsreiche Gegner in drei klar verschiedenen Stärken; Einsteiger haben eine Chance.
- Läuft vollständig im Browser, nach dem ersten Laden offline; installierbar auf iPad und iPhone.
- Zwei Sprachen (Deutsch, Englisch), zwei Farbthemen.

**Nicht-Ziele**

- Kein Mehrspieler über das Netz, keine Konten, kein Server, keine Bestenlisten.
- Keine Werbung, kein Tracking, keine Netzwerkanfragen nach dem ersten Laden (Repo-Regel).
- Keine Sonderkarten-Erweiterungen der Referenz.

## 2. Nutzer und Plattformen

| Punkt | Festlegung |
|---|---|
| Spieler | fest 4: eine Person gegen 3 Bots |
| Geräte | iPad quer und hoch (Safari, Homescreen-App); Desktop-Browser bis Full HD; iPhone quer und hoch |
| Eingabe | Touch zuerst; Maus; Tastenkürzel am Desktop (N neues Spiel, S Einstellungen, H Regeln) |
| Netz | nur beim ersten Laden |

## 3. Spielregeln

### 3.1 Überblick

| Regelpunkt | Augur | Abweichung von der Referenz |
|---|---|---|
| Kartensatz | 52 Farbkarten (französisches Blatt 2–10, B, D, K, A; zweifarbig), 4 Zauberer, 4 Narren | Blatt statt Zahlenkarten 1–13 |
| Rundenzahl | 3 / 10 / 15, Voreinstellung 10 | Referenz bei 4 Spielern: 15 |
| Austeilen | Runde n: n Karten je Spieler; erster Geber zufällig, dann im Uhrzeigersinn | – |
| Trumpf | oberste Restkarte: Farbkarte → ihre Farbe; Narr → kein Trumpf; Zauberer → Geber wählt (3.3). **Letzte Runde immer ohne Trumpf**, auch bei 3 oder 10 Runden | letzte Runde auch bei kurzen Spielen trumpflos (zum Testen des Spielendes) |
| Ansage | links vom Geber, reihum; Geberregel einstellbar (3.4) | Hausregel |
| Bedienen | Farbe der ersten Farbkarte bedienen; Zauberer und Narr immer erlaubt; „Zauberer zuerst“ einstellbar (3.5) | Hausregel als Voreinstellung |
| Stichgewinn | erster Zauberer; sonst höchster Trumpf; sonst höchste Karte der Bedienfarbe; nur Narren → erster Narr | – |
| Wertung | getroffen: 20 + 10 je Stich; sonst −10 je Stich Abweichung | – |
| Spielende | meiste Punkte; Gleichstand teilt den Platz | – |
| Erste Runde | „Stirnrunde“ einstellbar (3.6) | Zusatzregel |

### 3.2 Kartensatz und Rangfolge

60 Karten: 4 Farben × 13 Werte (Ass höchste), 4 Zauberer, 4 Narren. Jede Karte hat eine eindeutige ID 0–59,
auch jeder Zauberer und jeder Narr. Zauberer und Narren tragen je eines der vier Farbsymbole, nur als
Gestaltung.

### 3.3 Trumpfwahl nach aufgedecktem Zauberer

- **Bot als Geber:** Farbe mit den meisten Karten, bei Gleichstand höhere Wertsumme, dann feste Reihenfolge.
- **Mensch als Geber:** Dialog mit der eigenen Hand und vier Farbknöpfen; erst danach beginnt die Ansage.
- Die Trumpfanzeige zeigt den Zauberer und die gewählte Farbe.

### 3.4 Ansage und Geberregel

- Erlaubt sind 0 bis n Stiche; der Geber sagt zuletzt an.
- **Geberregel** (Voreinstellung an): Der letzte Bieter darf nicht so ansagen, dass die Summe aller Ansagen
  der Stichzahl entspricht. Der gesperrte Wert ist nicht wählbar und mit Hinweis gekennzeichnet.
- **Ansagefenster** (außer in der Stirnrunde, 3.6): fast so groß wie der Spieltisch (25 px Rand, auf dem
  iPhone höchstens 8 px; am Desktop in der Größe begrenzt, damit es nicht leer wirkt). Hand und Rundeninfo
  bleiben sichtbar. Von oben nach unten:
  - „Wie viele Stiche machst du?“ mit der Rundennummer;
  - die Spieler angeordnet wie am Tisch (Bot 2 oben, Bot 1 links, Bot 3 rechts, der Mensch unten), jeder mit
    seiner Ansage („–“ = noch offen), der Geber markiert;
  - „Bisher angesagt: N Stiche“ (Summe);
  - die Zahlenknöpfe (bei vielen Werten in mehreren Zeilen) und der Hinweis zur Geberregel.
- Die Summe der Ansagen steht nur im Ansagefenster, nicht in der Rundeninfo.
- Wer Geber ist, zeigt ein Abzeichen am Platz.

### 3.5 Ausspielen und Bedienen

- Spielbare Karten sind hell und leicht angehoben, nicht spielbare deckend abgedunkelt. Ein Tipp auf eine
  nicht spielbare Karte zeigt einen kurzen Hinweis.
- **Zauberer zuerst:** *nächste Farbkarte bestimmt* (Voreinstellung, Hausregel): die erste Farbkarte nach
  dem Zauberer setzt die Bedienfarbe, der Stich geht trotzdem an den Zauberer. *Frei* (Referenz): nach einem
  Zauberer als erster Karte sind alle Karten frei.
- Narr zuerst: die erste Farbkarte setzt die Bedienfarbe.
- Die Anzeige „Angespielte Farbe“ zeigt die Bedienfarbe oder „frei“.

### 3.6 Stirnrunde (Variante für Runde 1)

Voreinstellung **an**. In Runde 1 liegt die eigene Karte verdeckt, die Karten der Bots liegen offen an ihren
Plätzen. Nach allen Ansagen wird aufgedeckt und gespielt. Bots rechnen alle möglichen eigenen Karten durch
und sagen 1 ab einer Gewinnwahrscheinlichkeit von 3/7 an (Wertung +30/−10 gegen +20/−10), Rauschen und
Neigung ihrer Stufe wirken darauf. Ansage- und Trumpffenster sind in dieser Runde schmal und sitzen unten,
damit die offenen Karten frei bleiben. Das Ansagefenster zeigt die Frage, den Hinweis zur Stirnrunde, die
Zahlenknöpfe und den Hinweis zur Geberregel, aber keine bisherigen Ansagen (sie stehen an den Plätzen). Nur wenn
der Mensch Geber ist, steht darin „Du bist der Geber und sagst als 4. an“, weil das Fenster die
Geber-Markierung am eigenen Platz verdeckt.

### 3.7 Wertung und Spielende

Nach jeder Runde ein Dialog mit Ansage, Stichen und Punkten aller Spieler (über dem Tisch, der letzte Stich
bleibt im Querformat sichtbar). Nach der letzten Runde Rangliste (gleiche Punkte = gleicher Platz) mit
„Neues Spiel“. Links und rechts der Überschrift „Spielende“ steht je ein
kleiner Pokal (eigene Zeichnung in der Linienfarbe des Themas).

### 3.8 Einstellungen

| Gruppe | Einstellung | Werte | Voreinstellung |
|---|---|---|---|
| Allgemein | Rundenzahl | 3 / 10 / 15 | 10 |
| | Farbthema | Navy / Dunkelgrün (5.3) | Navy |
| | Sprache | Deutsch / English | Gerätesprache |
| Hausregeln | Geberregel | an / aus | an |
| | Zauberer zuerst | nächste Farbkarte bestimmt / frei | nächste Farbkarte bestimmt |
| | Stirnrunde | an / aus | an |
| Bots | Gegner | Leicht / Mittel / Schwer (4.3) | Mittel |
| | Bot-Tempo | langsam / normal / schnell (2 / 1 / 0,4 s je Zug) | normal |

Regeländerungen gelten ab dem nächsten Spiel; Thema, Sprache und Tempo sofort. Darunter „Credits“ (8) und
klein Release und Version („Augur 1.2 · Version 9“; `RELEASE` und `APP_VERSION` in `config.js`, die
Version = `VERSION` in `sw.js`). Mit Maus ist die Schrift in Einstellungen und
Regeln etwas kleiner.

## 4. Bots

### 4.1 Ziel

Drei klar verschieden starke Bot-Typen; die Einstellung „Gegner“ wählt, wer mitspielt. Alle Parameter
stehen als Daten in `js/bots/profiles.js` und lassen sich ohne Code-Änderung anpassen.

### 4.2 Fähigkeitsmodell

| Parameter | Wirkung |
|---|---|
| `bid.method` | `heuristic` (Handbewertung) oder `simulate` (je Ansagewert Stichprobenwelten durchspielen, beste erwartete Punktzahl) |
| `bid.bias`, `bid.noise` | systematische und zufällige Abweichung der Ansage |
| `play.method`, `play.algorithm` | `heuristic` oder `montecarlo` mit Suchverfahren A–D (4.6) |
| `play.rollouts` | Simulationen je Zug (Anzahl, nicht Zeit: gleiche Stärke auf jedem Gerät) |
| `play.endgameCards` | ab dieser Kartenzahl je Hand exakte Endspielsuche (Variante C) |
| `play.inference` | Wissen über Gegnerhände: `none`, `voids` (Fehlfarben), `voids+bids` |
| `play.mistakeRate` | Anteil zufälliger statt bester Züge |
| `play.timeLimitMs` | Schutz vor Ausreißern auf langsamen Geräten (2 s) |
| `trump.method` | Trumpfwahl als Geber |

Die Suche läuft in einem Web Worker; lädt der Worker nicht (offline in WebKit beobachtet) oder meldet er sich
nach dem Start 5 s lang nicht (in WebKit läuft er selten ohne jede Fehlermeldung nicht an), rechnet
`bot-client.js` im Seiten-Thread weiter. Bots sehen nur ihre eigene Sicht (`bots/view.js`); ihr Zufall wird je
Entscheidung aus Spiel-Seed und Stellung abgeleitet (reproduzierbar, auch nach dem Laden).

### 4.3 Stärkestufen und Besetzung

| Stufe | Ansage | Spiel |
|---|---|---|
| Anfänger | Heuristik, Rauschen 0,8 | Heuristik, `mistakeRate` 0,22 |
| Fortgeschritten | Heuristik, Rauschen 0,2 | Monte-Carlo D, 20 Rollouts, Fehlfarben |
| Experte | Simulation | Monte-Carlo D, 4000 Rollouts, Fehlfarben + Ansagen, Endspielsuche ab 3 Karten |

| Gegner | Bot 1 (links) | Bot 2 (oben) | Bot 3 (rechts) |
|---|---|---|---|
| Leicht | Anfänger | Anfänger | Fortgeschritten |
| **Mittel** | Anfänger | Fortgeschritten | Experte |
| Schwer | Experte | Experte | Experte |

Die Stufe steht am Tisch hinter dem Namen („Bot 3 · Experte“). Es gibt keine Spielstile am Tisch; `play.style`
existiert nur noch für den Simulator.

### 4.4 Korrekturen gegenüber der Python-App

Eindeutige Karten-IDs (die Python-Determinisierung gab Gegnern keine Zauberer/Narren, sobald der Bot einen
hielt); Fehlfarben- und Ansage-Inferenz tatsächlich verdrahtet; echter mehrstufiger Suchbaum (Variante D);
Rundenende über die Zahl gespielter Stiche; aller Zufall geseedet.

### 4.5 Statistische Validierung

Simulator `tools/bot-eval.mjs` (Node, gleiche Module wie das Spiel, feste Seeds, Sitze rotiert, CSV nach
`tools/out/`), Auswertung in `design/bot-eval.ipynb` (pandas, scipy). Hypothesen (Niveau 1 %, je Vergleich
mindestens 500 Partien à 15 Runden):

- **H1** Experte > Fortgeschritten > Anfänger in Durchschnittspunkten,
- **H2** dieselbe Reihenfolge in Siegquote und Trefferquote der Ansagen,
- **H3** ein Anfänger gewinnt gegen drei Fortgeschrittene in weniger als 15 % der Partien,
- **H8** Verfahrensvergleich A–D bei gleichem Budget.

Ergebnisse: [implementation.md](implementation.md), „Bot-Validierung“. Die langen Läufe sind nicht Teil der
Tests; ein kurzer geseedeter Unit-Test prüft nur, dass der Simulator läuft und Experte vor Anfänger liegt.
**Erneut laufen lassen** nach jeder Änderung an `bots/profiles.js` oder an der Suche.

### 4.6 Suchverfahren

Austauschbar über `play.algorithm`, aufgebaut aus gemeinsamen Modulen in `js/bots/search/` (Determinisierung,
Inferenz, Rollout, Bewertung):

| Variante | Inhalt |
|---|---|
| A | PIMC: Determinisierung, UCB über die eigenen Karten, heuristische Rollouts (Port des Python-Verfahrens) |
| B | A + Inferenz + Ansage per Simulation |
| C | B + exakte Mehrspieler-Endspielsuche ab `play.endgameCards` |
| D | IS-MCTS (Single Observer) mit den Bausteinen von B – **im Einsatz** (Fortgeschritten, Experte), weil es im Vergleich klar vorn lag |

Neuronale Verfahren sind eine Option für später (9).

## 5. Bedienoberfläche

### 5.1 Elemente des Spieltischs

- **Titelzeile:** Bussard-Wappen und „Augur“; rechts Stichübersicht, Regeln, Einstellungen und ganz
  rechts „Neues Spiel“ (Symbol: Karte mit Plus, eigene Zeichnung; läuft ein Spiel, wird vorher nachgefragt; auch Taste N). Die
  Einstellungen haben keinen eigenen Knopf „Neues Spiel“. In der
  installierten iPad-App beginnt die Zeile 25 px unter der Statusleiste.
- **Rundeninfo:** Runde („Runde 3 / 10“), Statuszeile („Du bist dran“, „Deine Ansage“, „Bot 2 ist am Zug“),
  Trumpf, angespielte Farbe.
- **Trumpfanzeige:** im Querformat (iPad, Desktop) die ganze Karte. Im iPad-Hochformat und auf dem iPhone (hoch
  und quer) statt des Kartenbilds ein eigenes Feld mit den großen Eckzeichen der linken oberen Ecke: Wert und
  Farbsymbol, bei Zauberer und Narr Z/N bzw. W/J. Auf dem iPhone zeigen
  in der Stirnrunde auch die offenen Karten der Bots und in allen Runden die Karten im Stich auf dem Tisch und die
  eigenen Handkarten dieses Feld; die Handkarten liegen dort ohne Überlappung nebeneinander (iPad und Desktop: die
  ganze Karte).
- **Tisch:** Stich in der Mitte über dem Bussard-Wasserzeichen; Bots links, oben, rechts, der Mensch unten.
  Am Spieler am Zug ein kleiner Bussardkopf, der Platz ist hervorgehoben.
- **Stichanzeige je Spieler:** im Querformat Federn (Umriss = offen, gefüllt = gewonnen, grün bei genau
  getroffener Ansage, rot über der Ansage), Runden 1–10 gleich breit, 11–15 schmaler; dazu „gewonnen /
  angesagt“ als Zahl. Im iPad-Hochformat und auf dem iPhone statt Federn eine Info-Blase („noch 2“, „genau“,
  „1 zu viel“). Auf dem iPhone hoch steht die Stärke der seitlichen Gegner in einer eigenen Zeile.
- **Spielstand:** Tabelle je Runde, laufende Runde hervorgehoben; im Hochformat und auf dem iPhone eine Zeile
  „Spielstand ▾ / Du 120 · B1 80 · B2 95 · B3 60“, ein Tipp öffnet die volle Tabelle.
- **Dialoge:** Ansage, Trumpfwahl, Rundenende, Spielende, Einstellungen, Regeln (5.6), Stichübersicht,
  „Spiel läuft – fortsetzen oder neu?“.
- Animationen: Karte in den Stich, Stich zum Gewinner; `prefers-reduced-motion` wird beachtet.

### 5.2 Layout

Grundaufteilung (vom Nutzer vorgegeben, bei Änderungen beibehalten): Tisch in der Mitte, Hand unten,
Rundeninfo links bzw. oben, Spielstand rechts bzw. als Zeile. Größen skalieren mit der Höhe (CSS Grid), Sicherheitsabstände
über `env(safe-area-inset-*)`. Hand sortiert: Zauberer, Kreuz, Pik, Herz, Karo (je absteigend), Narren.

| Layout | Bedingung (CSS) | Aufbau |
|---|---|---|
| **Querformat** (iPad, Desktop) | Standard | Rundeninfo links, Tisch Mitte, Spielstand rechts; Hand in einer Reihe, bis 15 Karten überlappend |
| **iPad hoch** | `orientation: portrait` und Breite ≥ 700 px | eine Info-Zeile (Runde/Status, Trumpf als Eckfeld, Bedienfarbe, Spielstand-Zeile); Tisch 42 % der Höhe, Stich als kompaktes Kreuz; Hand ab 6 Karten in **zwei Reihen** |
| **iPhone quer** | `orientation: landscape` und Höhe < 500 px | Info-Zeile mit den Knöpfen, Titel nur für Screenreader; kompakter Tisch mit Namensschildern und Info-Blasen; Hand in einer Reihe ohne Überlappung; Rundenergebnis über dem ganzen Tisch |
| **iPhone hoch** | `orientation: portrait` und Breite < 700 px | Titelzeile mit Knöpfen; Info-Block (Runde/Status, Trumpf, Bedienfarbe, darunter die Spielstand-Zeile); Tisch ein Drittel der Höhe (mindestens 13,5rem) mit Namensschildern, Info-Blasen und Stich als Kreuz; Hand bis 10 Karten in **zwei**, ab 11 Karten in **drei Reihen**. Ansage-, Trumpf- und Rundenfenster liegen über dem Tisch (die Hand bleibt sichtbar); Spielstand, Stichübersicht, Regeln und Einstellungen kommen als Blatt von unten |

Kartenbreiten werden in CSS aus Platz und Kartenzahl berechnet (`view.js` setzt `--count`, `--rows`,
`--per-row` an `#hand`):

- **iPad hoch:** `min(9.6rem, (100cqw + (n−1)·1rem)/n, (100cqh − 1.2rem)/(1,4·r − 0,25·(r−1)))` mit n Karten je
  Reihe und r Reihen; die zweite Reihe überlappt die erste um ¼ Kartenbreite. Bei 820 px Breite: bis 10 Karten
  150 px, 15 Karten (8 + 7) etwa 100 px.
- **iPhone quer:** `min(4.2rem, (100cqw − (n−1)·0.2rem)/n)`, ohne Überlappung; 15 Karten passen in eine Reihe.
- **iPhone hoch:** `min(4.6rem, (100cqw − (n−1)·0.3rem)/n, (100cqh − 0.6rem − r·0.45rem)/r/1,25)`, ohne
  Überlappung, Höhe 1,25 × Breite, eigene Reihenzahl (`--rows-phone`, `--per-row-phone`; Umbrüche
  `.row-break.r2` bzw. `.r3`, Klasse `three` ab 11 Karten).

iPhone, Mindestgrößen: Grundschrift 12–15 px, Beschriftungen, Statuszeile, Geber-Abzeichen und Info-Blasen
mindestens 10 px, Knöpfe mindestens 44 × 44 px. Quer: bis 720 px Breite stehen die Beschriftungen zweizeilig;
Bezugsgrößen 844 × 390, 750 × 342, 667 × 375. Hoch: Bezugsgrößen 390 × 664 (Safari), 390 × 844 (App),
375 × 553 (iPhone SE in Safari, dort kleinere Stichkarten). In der Stirnrunde liegen die offenen Karten der
seitlichen Gegner unter dem Namen, das schmale Ansagefenster unten im Tisch lässt sie frei.

### 5.3 Farbthemen

Zwei Themen als CSS-Variablen in `css/themes.css`, beide mit den Bussard-Verzierungen (5.7):

| Variable | Rolle | Navy (Voreinstellung) | Dunkelgrün |
|---|---|---|---|
| `--bg` | Grund | `#0A2846` | `#0F261D` |
| `--panel` | Flächen, Knöpfe | `#12305A` | `#173A2D` |
| `--table` | Tisch | `#1D4470` | `#1C4535` |
| `--dialog` | Dialoge | `#0C2A4E` | `#112E23` |
| `--line` | Linien, Rahmen, Bussard, Federn | Gold `#D9B45A` | Kupfer `#C98A3D` |
| `--highlight` | Status, Hervorhebung, Überschrift „Spielstand“ | `#EAC55F` | `#E8B44A` |
| `--text` / `--muted` | Text / Beschriftungen | `#F0EAD6` / `#B9C4D3` | `#EFE6D2` / `#B9C9BD` |
| `--hit` | Ansage getroffen | `#5FD08F` | `#7FD49A` |

Knöpfe: Bestätigen `#147A55`, Weiter `#1D63D8`. Kontraste nach WCAG AA, geprüft mit axe-core. Kupfer ist auf
Dunkelgrün für kleine Schrift zu schwach und wird nur für Linien und große Schrift verwendet.

### 5.4 Kartengestaltung

- **Farbkarten:** SVG von RevK (Adrian Kennard, CC0), Variante mit einfachem Pik-Ass, Bildkarten nach einem
  gemeinfreien Blatt um 1870. Zweifarbig: Pik und Kreuz schwarz, Herz und Karo rot; das Blau der Gewänder
  dunkler (`#17377A`). Eckzeichen B/D/K/A (de) bzw. J/Q/K/A (en) als eigene Pfade.
- **Zauberer und Narren:** eigene Zeichnungen, Zaubererhut bzw. Narrenkappe mit Farbsymbol; Buchstaben Z/N (de)
  bzw. W/J (en).
- **Rückseite:** Bussard-Medaillon (5.7) auf Rautengitter, Linien in Gold, Grund Nachtblau bzw. Dunkelgrün je Thema.
- Jede Figuren- und Sonderkarte hat ein Bild. Erzeugt von `js/cardart.js` aus `js/cardart-data.js`.

### 5.5 Sprache

Alle Texte in `js/i18n.js` (de/en), Startsprache = Gerätesprache, umschaltbar in den Einstellungen. Kein
sichtbarer Text im Code außer über Schlüssel.

### 5.6 Hilfe-Popup mit den Spielregeln

- Textvorlage: [spielregeln.md](spielregeln.md) (deutsch, in eigenen Worten nach der Referenz) und
  [rules-en.md](rules-en.md); im Spiel als strukturierte Daten in `js/rules-text.js`.
- Oben ein Kasten „In diesem Spiel gilt“ mit den aktiven Einstellungen; im Abschnitt „Einstellbare Varianten“
  ist die aktive Wahl markiert.
- Öffnen über ?-Symbol, Taste H und die Info-Symbole neben den Hausregeln in den Einstellungen (springt zum
  Abschnitt); schließen per Knopf, Tippen außerhalb, Escape. Ein laufender Bot-Zug wartet, solange es offen ist.
- Ändert sich eine Regel oder Einstellung, werden `spielregeln.md`, `rules-en.md`, `rules-text.js` und diese
  PRD gemeinsam angepasst.

### 5.7 Gestaltung „Der Bussard“

Leitidee: Ein Augur deutet den Vogelflug. In beiden Farbthemen:

- **Bussardkopf** (eigene Zeichnung, `assets/bussard/head.svg`, Profil mit Hakenschnabel und strengem Blick) als
  Wappen vor „Augur“, als Wasserzeichen hinter dem Stich (12 % Deckkraft), klein am Namen des Spielers am Zug,
  als Medaillon (Kreis, Kopf darin angeschnitten) auf der Kartenrückseite und im App-Icon (Homescreen). Pfad
  einmal in `assets/bussard/head.svg` und als `BUZZARD_HEAD` in `js/cardart.js` (Unit-Test prüft Gleichheit);
  Icons erzeugt `tools/make-icons.mjs`.
- **Federn** (`feather.svg`, `feather-open.svg`) als Stichanzeige (5.1).
- Alle Motive sind CSS-Masken in der Linienfarbe des Themas (`--line`), mit `-webkit-mask` für Safari.
- **Schrift:** Titel, Runde, Namen und „Spielstand“ in Cormorant SC Bold (SIL OFL, mit ausgeliefert,
  `assets/fonts/`); sonst Systemschrift.
- Tisch mit Linienrand (auf dem iPhone 1 px), Flächen mit dünnem Rand in Linienfarbe.
- Texte schlicht: Punktetafel „Spielstand“ / „Score“, Statuszeile „Du bist dran“ / „Your turn“.
- Schmuck nur dort, wo er keine Information verdeckt; Karten und Bedienung bleiben unverändert.

## 6. Persistenz

- Einstellungen und laufendes Spiel (vollständiger Zustand mit Seed und Zufallsstand) nach jedem Zug in
  `localStorage`, Präfix `augur.`. Beim Öffnen: „Spiel läuft – fortsetzen oder neu?“.
- Funktioniert auch, wenn `localStorage` fehlt oder wirft (dann ohne Speichern).
- Spielergebnisse werden so gespeichert, dass eine spätere Statistik (9) sie auswerten kann.

## 7. Technische Anforderungen

- **Sprache:** ES-Module, JSDoc-Typen, `tsc --noEmit` mit `checkJs` + `strict` (`jsconfig.json`, Typen in
  `js/types.d.ts`). Kein Build-Schritt, kein Framework.
- **Struktur:** reine Logik ohne DOM (`cards.js`, `deal.js`, `rules.js`, `scoring.js`, `state.js`, `rng.js`,
  `config.js`, `i18n.js`, `cardart.js`, `rules-text.js`, `bots/`); DOM in `view.js`, `controller.js`,
  `dialogs.js`, `storage.js`, `main.js`; Worker `bots/bot.worker.js` + `bots/bot-client.js`; `css/base.css`
  (Layouts), `css/themes.css`; `assets/` (Karten, Bussard, Schrift, `LICENSES.md`); `sw.js`,
  `manifest.webmanifest`, `icons/`.
- **PWA:** Manifest `standalone`, Icons 192/512/maskable, `apple-touch-icon`; Service Worker mit Precache aller
  genutzten Dateien (auch der in CSS per `url()` geladenen) und `VERSION`-Konstante. Jede Änderung an
  ausgelieferten Dateien erhöht `VERSION` (und `APP_VERSION` in `config.js`, gleicher Wert); geprüft in 7 Tests.
- **Zufall:** geseedeter Generator für Mischen und Bots; `?seed=` in der URL für Tests, dazu `speed=instant`.
- **Tests:** Unit mit `node --test`, E2E mit Playwright in sechs Projekten (`iphone`, `iphone-landscape`,
  `ipad-portrait`, `ipad-landscape` in WebKit; `desktop`, `desktop-fullhd` in Chromium); `retries: 0`.
  Volle Suite auf GitHub Actions (`.github/workflows/augur.yml`); Screenshot-Baselines nur dort (Linux).
  Vor einem Merge nach `main` prüft der Workflow, dass `VERSION` gegenüber `main` erhöht wurde, wenn sich
  ausgelieferte Dateien geändert haben.
- **Hosting:** GitHub Pages aus `main`, Unterpfad `/niceties/augur/`.
- **Leistung:** Experte-Zug auf dem iPad (A14 oder neuer) höchstens etwa 1 s; die Oberfläche reagiert
  während der Berechnung.

## 8. Herkunft und Lizenzen

- Name „Augur“: vor einer breiteren Veröffentlichung in DPMAregister und EUIPO/TMview prüfen (bisher nur
  Websuche). Nicht „Wizard“, keine AMIGO-Begriffe oder -Grafiken; Regeltext in eigenen Worten.
- Fremde Ressourcen: RevK-Karten (CC0, Nennung gewünscht), Cormorant SC (SIL OFL 1.1). Eigene Zeichnungen:
  Hüte, Rückseite, Bussard, Federn. Alles in `assets/LICENSES.md` und unter „Credits“ in den Einstellungen;
  ein Unit-Test prüft, dass jede Datei unter `assets/` dort steht.
- Fremde Icons nur unter einer Lizenz, die Bearbeitung und Weitergabe erlaubt (Flaticon scheidet aus).
- Die PNG-Karten der Python-App (Byron Knoll, Pik-Ass unklarer Herkunft) werden nicht verwendet.

## 9. Weiterentwicklung

Ohne feste Reihenfolge:

- **Lokale Statistik:** Spiele, Siege, Trefferquote der Ansagen (Daten werden schon gespeichert, 6).
- **Bots:** tiefere Suche für Experte; die Besetzungen „Leicht“ und „Schwer“ statistisch prüfen; neuronale
  Verfahren als Option.

## 10. Akzeptanzkriterien

- Ein volles Spiel mit 3, 10 und 15 Runden läuft offline auf iPad (Homescreen-App), iPhone (quer und hoch) und Desktop.
- Alle Regeln aus 3 sind als Unit-Tests abgedeckt, jede Einstellung aus 3.8 in beiden Stellungen.
- Hilfe-Popup mit allen Regeln in beiden Sprachen und den aktiven Einstellungen.
- H1–H3 und H8 sind belegt (4.5).
- Sprache, Thema und laufendes Spiel bleiben nach Neustart erhalten.
- Keine Netzwerkanfrage nach dem ersten Laden; keine Grafiken unklarer Herkunft.
- axe-Prüfung ohne Verstöße in allen Layouts und Themen.

## 11. Quellen

- AMIGO: *Wizard*, Spielregel Art.-Nr. 02454, <https://blog.amigo-spiele.de/content/ap/rule/02454-DE-AmigoRule.pdf>.
- Adrian Kennard (RevK): SVG-Spielkarten, <https://www.me.uk/cards/>, CC0.
- Cormorant (Catharsis Fonts), <https://github.com/CatharsisFonts/Cormorant>, SIL OFL 1.1; Datei aus
  `@fontsource/cormorant-sc` 5.3.1.
- Python-App PeterWazinski/Wizard, Commit `3f34050`; Referenzaufnahmen in `design/reference/`.
- Literatur zu den Suchverfahren (4.6; als Abstract bzw. Zusammenfassung gelesen):
  - Long, Sturtevant, Buro, Furtak: „Understanding the Success of Perfect Information Monte Carlo Sampling in
    Game Tree Search“, AAAI 2010, doi:10.1609/aaai.v24i1.7562.
  - Cowling, Powley, Whitehouse: „Information Set Monte Carlo Tree Search“, IEEE TCIAIG 4(2), 2012,
    <https://eprints.whiterose.ac.uk/75048/>.
  - Rebstock, Solinas, Buro, Sturtevant: „Policy Based Inference in Trick-Taking Card Games“, IEEE CoG 2019,
    <https://arxiv.org/abs/1905.10911>.
  - Schumacher, Pleines: „Improving Bidding and Playing Strategies in the Trick-Taking game Wizard using Deep
    Q-Networks“, IEEE CoG 2022, <https://arxiv.org/abs/2205.13834>.
