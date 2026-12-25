# 6 Wespen sind zu viel – Product Requirements Document

Stand: 2026-12-25 · umgesetzt als Release 1.0 (Version 5)

„6 Wespen sind zu viel“ ist ein Karten-Ablegespiel für den Browser: ein Mensch gegen drei Bots. Alle
wählen gleichzeitig eine Karte, die Karten wandern der Größe nach an vier Reihen; wer die sechste Karte an eine
Reihe legt, nimmt die Reihe und kassiert Stiche. Statisches HTML, CSS und ES-Module ohne Server, offline-fähig,
installierbar als Homescreen-App. Technische Grundlage: [template-js-pwa](https://github.com/PeterWazinski/template-js-pwa)
und Module aus [Augur](../../augur/). Referenzregel: AMIGO, *6 nimmt!*, Art.-Nr. 04910.

Dieses Dokument beschreibt den **aktuellen Soll-Stand** und die geplante Weiterentwicklung, ohne
Entscheidungsgeschichte (die steht in Git). Umsetzung: [implementation.md](implementation.md).

---

## 1. Ziele und Nicht-Ziele

**Ziele**

- Regelkonform nach dem Grundspiel der Referenz.
- Release 1: fest 4 Spieler (Mensch und 3 Bots).
- Jeder Schritt am Tisch ist nachvollziehbar: Man sieht immer, warum welche Karte wohin kommt und wer eine Reihe nimmt.
- Eigenständige, helle und luftige Gestaltung mit Wespen, ausdrücklich keine Pokertisch-Anmutung.
- Läuft nach dem ersten Laden offline; installierbar auf iPad und iPhone.
- Zwei Sprachen (Deutsch, Englisch), ein Farbthema.

**Nicht-Ziele**

- Keine Profivariante (reduzierter Kartensatz, offene Kartenauswahl) und keine weiteren Hausregeln.
- Keine wählbare Spielerzahl in Release 1 (3 und 5 Spieler: 9).
- Kein Mehrspieler, weder über das Netz noch an einem Gerät; keine Konten, kein Server, keine Bestenlisten.
- Keine Werbung, kein Tracking, keine Netzwerkanfragen nach dem ersten Laden (Repo-Regel).

## 2. Nutzer und Plattformen

| Punkt | Festlegung |
|---|---|
| Spieler | fest 4: eine Person gegen 3 Bots |
| Geräte | iPad quer und hoch (Safari, Homescreen-App); iPhone ab 6 Zoll hoch und quer; Desktop-Browser bis Full HD |
| Nicht unterstützt | Handys unter 6 Zoll (z. B. iPhone SE, iPhone mini): keine Anpassung, keine Tests |
| Eingabe | Touch zuerst; Maus; Tastenkürzel am Desktop (N neues Spiel, S Einstellungen, H Regeln) |
| Netz | nur beim ersten Laden |

## 3. Spielregeln

### 3.1 Begriffe

| Begriff | Bedeutung |
|---|---|
| Stich | ein Minuspunkt; jede Wespe auf einer Karte ist ein Stich |
| Wespennest | die Karten, die ein Spieler im laufenden Durchgang genommen hat (verdeckt, nur die Stichzahl ist sichtbar) |
| Runde | alle spielen je eine Karte aus, die Karten werden angelegt |
| Durchgang | 10 Runden, danach Wertung und neues Austeilen |
| Spiel | so viele Durchgänge, bis jemand die Zielpunktzahl erreicht |

### 3.2 Kartensatz

104 Karten mit den Zahlen 1–104, jede genau einmal. Es gibt keine Farben, keinen Trumpf und keine
Sonderkarten. Die Zahl der Wespen folgt aus der Kartenzahl; es gilt die erste passende Zeile:

| Karten | Wespen | Anzahl Karten | Stiche zusammen |
|---|---|---|---|
| 55 | 7 | 1 | 7 |
| übrige Vielfache von 11 (11, 22, … 99) | 5 | 8 | 40 |
| Vielfache von 10 (10, 20, … 100) | 3 | 10 | 30 |
| übrige Zahlen mit Endziffer 5 (5, 15, … 95) | 2 | 9 | 18 |
| alle anderen | 1 | 76 | 76 |
| **Summe** | | **104** | **171** |

### 3.3 Austeilen

- Alle 104 Karten werden gemischt. Jeder Spieler erhält 10 Karten; 4 weitere Karten eröffnen offen die vier Reihen.
- Die übrigen Karten bleiben unbekannt und bis zum nächsten Durchgang aus dem Spiel: 60 bei 4 Spielern.
- Es gibt keinen Geber und keine Sitzreihenfolge mit Wirkung auf das Spiel.

### 3.4 Ausspielen

1. Alle wählen **gleichzeitig und verdeckt** eine Handkarte. Jede Handkarte ist immer erlaubt.
2. Haben alle gewählt, werden die Karten gemeinsam aufgedeckt.
3. Die Karten werden **aufsteigend nach ihrer Zahl** angelegt, die niedrigste zuerst. Jede Karte wird vollständig
   abgehandelt (3.5), bevor die nächste an die Reihe kommt.

### 3.5 Anlegen

Für jede Karte gilt genau einer dieser Fälle:

| Fall | Bedingung | Folge |
|---|---|---|
| **Anlegen** | Mindestens eine Reihe endet mit einer kleineren Zahl, und die passende Reihe hat weniger als 5 Karten | Die Karte kommt an die Reihe mit der **größten Endkarte, die kleiner ist als die Karte** (kleinste Differenz) |
| **Volle Reihe** | Die so bestimmte Reihe hat bereits 5 Karten | Der Spieler nimmt die 5 Karten in sein Wespennest; seine Karte beginnt die Reihe neu |
| **Zu niedrig** | Die Karte ist kleiner als alle vier Endkarten | Der Spieler **wählt eine beliebige Reihe**, nimmt alle ihre Karten in sein Wespennest; seine Karte beginnt die Reihe neu |

- Die Zielreihe ist außer im Fall „Zu niedrig“ eindeutig; es gibt nichts zu entscheiden.
- Maßgeblich ist der Tisch im Moment des Anlegens, nicht der beim Ausspielen: Eine zuvor angelegte Karte kann
  die Zielreihe ändern.
- Genommene Karten kommen nie auf die Hand.
- Höchstens ein Spieler je Runde kann „Zu niedrig“ sein: Nach seiner Karte passt jede weitere, höhere Karte mindestens
  an diese Reihe.

### 3.6 Wertung und Spielende

- Nach 10 Runden zählt jeder die Wespen in seinem Nest; sie werden zum Spielstand addiert. Karten, die am Ende in den
  Reihen liegen, zählen für niemanden.
- Hat nach einer Wertung mindestens ein Spieler **66 oder mehr** Stiche, endet das Spiel; sonst folgt ein neuer Durchgang.
  Das Spiel endet nie mitten im Durchgang.
- Es gewinnt, wer die **wenigsten** Stiche hat. Gleiche Stichzahl bedeutet gleicher Platz, auch beim Sieg.

### 3.7 Prüfbeispiele

Eigene Beispiele als Vorlage für Unit-Tests. Endkarten der Reihen in Klammern:

| Ausgangslage | Ausgespielt | Erwartung |
|---|---|---|
| Reihen 1–4 enden auf (20), (38), (47), (71), alle mit weniger als 5 Karten | 39, 48, 70, 72 | 39 → Reihe 2; 48 → Reihe 3; 70 → Reihe 3; 72 → Reihe 4 |
| Reihe 1: 8, 9, 13, 16, 20; übrige Endkarten (38), (47), (71) | 24 | Reihe 1 ist voll: 5 Karten mit zusammen 7 Stichen nehmen, Reihe 1 = 24 |
| Endkarten (20), (38), (47), (71) | 6, 9 | 6 ist zu niedrig: Spieler wählt z. B. Reihe 2; Reihe 2 = 6; danach 9 → Reihe 2 |
| Reihe 3 endet auf (47) mit 4 Karten, Reihe 4 auf (71) | 50, 52 | 50 füllt Reihe 3 auf 5 Karten; 52 muss Reihe 3 nehmen |

### 3.8 Einstellungen

| Gruppe | Einstellung | Werte | Voreinstellung |
|---|---|---|---|
| Anzeige | Stichzähler | an / aus | aus |
| Bots | Schwierigkeit | Leicht / Mittel / Schwer (4.3) | Mittel |
| | Tempo | langsam / normal / schnell (5.3) | normal |
| Allgemein | Sprache | Deutsch / English | Gerätesprache |

Die Schwierigkeit gilt ab dem nächsten Spiel, alles andere sofort. Darunter „Credits“ (8) und klein
die Version.

## 4. Bots

### 4.1 Ziel

Drei Schwierigkeiten, die der Mensch über mehrere Durchgänge spürt. **Alle drei Bots sind vom selben Typ und gleich stark**; die
Schwierigkeit bestimmt nur, wie viele Simulationen sie je Entscheidung rechnen dürfen. Weil das Grundspiel einen hohen
Zufallsanteil hat, wird der Unterschied über viele Durchgänge gemessen (4.5), nicht am Einzelspiel.

### 4.2 Was ein Bot wissen darf

- **Sichtbar:** eigene Hand, die vier Reihen, alle bisher offen gespielten und genommenen Karten des Durchgangs, Stichzahlen und
  Spielstand aller Spieler.
- **Nicht sichtbar:** Hände der anderen, die beiseitegelegten Karten und **bereits gewählte, noch verdeckte Karten der
  laufenden Runde**. Die Bot-Sicht (`bots/view.js`) enthält diese Felder nicht; ein Unit-Test prüft das.
- Eine Bot-Entscheidung darf nicht von der Wahl des Menschen abhängen. Ihr Zufall wird aus Spiel-Seed,
  Durchgang, Runde und Platz abgeleitet (reproduzierbar, auch nach dem Laden).

### 4.3 Schwierigkeit

| Schwierigkeit | Simulationen je Entscheidung (Startwerte) |
|---|---|
| Leicht | 20 |
| **Mittel** | 100 |
| Schwer | 1000 |

Die Werte stehen als Daten in `js/config.js`. Bei „Zu niedrig“ nehmen die Bots immer die Reihe mit den wenigsten Stichen, bei
Gleichstand die oberste. Die Oberfläche zeigt am Platz der Bots keine Stärke.

### 4.4 Verfahren

- **Heuristik** (nur innerhalb der Simulation): bewertet jede Handkarte gegen den aktuellen Tisch: Differenz zur Zielreihe, freie Plätze darin, Stiche
  der Reihe, Risiko durch Gegnerkarten zwischen Endkarte und eigener Karte.
- **Monte-Carlo (PIMC):** unbekannte Karten zufällig auf die Gegnerhände verteilen, eigene Karte ausprobieren, den
  Durchgang mit der Heuristik und einem kleinen Zufallsanteil für alle zu Ende spielen; Auswahl über UCB. Aufbau wie `augur/js/bots/search/pimc.js`.
- **Bewertung:** eigene Stiche im Verhältnis zum Durchschnitt der Gegner, nicht nur absolut.
- Budget als **Zahl der Simulationen**, nicht als Zeit (gleiche Schwierigkeit auf jedem Gerät); Zeitgrenze 2 s nur als Schutz.
- Rückschlüsse aus dem Spielverhalten auf Gegnerhände, Baumsuche (IS-MCTS) und neuronale Verfahren gehören nicht zu
  Release 1.
- Die Suche läuft in einem Web Worker, mit Rückfall in den Seiten-Thread wie in Augur (`bot-client.js`).

### 4.5 Statistische Validierung

Simulator `tools/bot-eval.mjs` (Node, gleiche Module wie das Spiel, feste Seeds, Plätze rotiert). Messgröße: Stiche je
Durchgang. Niveau 1 %, je Vergleich mindestens 2000 Durchgänge:

- **H1** An einem gemischten Tisch erhält ein Bot mit mehr Simulationen im Mittel weniger Stiche (Leicht gegen Mittel, Mittel gegen
  Schwer).
- **H2** Ein fester Testspieler (Heuristik ohne Simulation) erhält gegen drei Bots „Schwer“ mehr Stiche als gegen „Mittel“ und
  gegen „Mittel“ mehr als gegen „Leicht“.

Lassen sich H1 oder H2 nicht belegen, wird die Zahl der Simulationen angepasst. Die langen Läufe sind nicht Teil der
Tests; ein kurzer geseedeter Unit-Test prüft nur, dass der Simulator läuft.

## 5. Bedienoberfläche

### 5.1 Elemente des Spieltischs

- **Titelzeile:** Titel; rechts „Durchgang 2, Runde 4 von 10“ (öffnet den Spielstand aller Durchgänge), Regeln und Einstellungen. Auf dem iPhone Kurztitel „6 Wespen“.
- **Statuszeile:** was gerade geschieht („Wähle eine Karte“, „Bots überlegen“, „Bot 2 nimmt Reihe 3: +8“,
  „Zu niedrig: Reihe wählen“).
- **Vier Reihen** untereinander mit je 5 Kartenplätzen auf einer eigenen Fläche. Bei 5 Karten färbt sich die Fläche gelb: Die
  nächste Karte nimmt die Reihe.
- **Stichzähler:** eigene schmale Spalte rechts **neben** den Reihenflächen, mit Abstand abgesetzt und mit „Stiche“ überschrieben. Je
  Reihe eine kleine Wabe ohne Rahmen mit der Stichsumme, deutlich kleiner als eine Karte (höchstens etwa 70 % der Kartenbreite), bei voller
  Reihe gelb. Mit der Einstellung „Stichzähler: aus“ entfällt die ganze Spalte, auch bei der Reihenwahl; die Reihen rücken in
  die Mitte, die Kartengröße bleibt gleich.
- **Plätze der Bots:** Name, „Nest“ (Stiche in diesem Durchgang), „Stand“ (Stiche aus den gewerteten Durchgängen)
  und die Karte der laufenden Runde (verdeckt, dann offen).
- **Eigener Platz:** Nest und Stand neben der Statuszeile, in allen Layouts.
- **Hand:** bis 10 Karten, aufsteigend sortiert, alle spielbar.
- **Dialoge:** Durchgangsende, Spielende, Spielstand (je Durchgang), Einstellungen (mit „Neues Spiel“), Regeln, „Weiterspielen?“ beim Öffnen mit laufendem Spiel. Auf dem iPhone
  kommen Einstellungen, Spielstand und Regeln als Blatt von unten. Das Spiel wartet, solange eines davon offen ist.

### 5.2 Ablauf einer Runde

1. Der Mensch tippt eine Karte an; sie ist damit gespielt (ein Tipp, wie in Augur). Die Karten der Bots liegen schon verdeckt an
   ihren Plätzen.
2. Die Bots decken gemeinsam auf. An allen vier Karten steht eine kleine **Nummer 1 bis 4**: die Reihenfolge, in der sie
   angelegt werden.
3. Die Karten werden **einzeln** angelegt. Je Karte: Karte und Zielreihe sind grün markiert, der freie Platz gestrichelt; dann
   fliegt die Karte dorthin. Die Statuszeile nennt Spieler, Karte und Reihe.
4. **Volle Reihe:** Die Reihe ist rot markiert, die sechste Karte bleibt daneben liegen, die Reihe leuchtet auf und wackelt kurz. Dann
   fliegen die fünf Karten zum Spieler, an seinem Platz erscheint „+8“, und die sechste Karte rückt an den Anfang.
5. **Zu niedrig:** Der Spieler wählt eine Reihe; ihre Karten fliegen zu ihm („+8“), danach kommt seine Karte an den Anfang.
6. Wählt der Mensch, sind alle vier Reihen grün umrandet und antippbar. Die gespielte Karte bleibt deutlich sichtbar, die übrige
   Hand ist abgeblendet. Eine Vorauswahl gibt es nicht.

### 5.3 Tempo und Animation

| Schritt | langsam | normal | schnell |
|---|---|---|---|
| Aufdecken und Reihenfolge zeigen | 2,1 s | 1,3 s | 0,6 s |
| Karte und Zielreihe markieren | 0,7 s | 0,45 s | 0,2 s |
| Flug der Karte | 0,9 s | 0,55 s | 0,25 s |
| Ergebnis stehen lassen | 0,5 s | 0,3 s | 0,15 s |
| Bot wählt eine Reihe | 1,4 s | 0,9 s | 0,4 s |
| Reihe fliegt zum Spieler | 1,3 s | 0,8 s | 0,35 s |
| zusätzlich bei voller Reihe | 1,5 s | 0,95 s | 0,45 s |

Eine Runde dauert damit bei „normal“ ohne Reihennahme etwa 6,5 s. Ein Tipp auf den Tisch überspringt den Rest der Runde, hält
aber an, wenn der Mensch eine Reihe wählen muss; Tipps auf die Handkarten überspringen nichts.
Während die Runde läuft, sind die Handkarten gesperrt. Wer dabei schnell weitertippt, spielt auch in der nächsten Runde nicht
aus Versehen: Eine Karte oder Reihe lässt sich erst wählen, wenn 0,45 s lang kein Tipp ins Leere ging.
`prefers-reduced-motion` ersetzt Bewegungen durch Ein- und Ausblenden.

### 5.4 Layout

Die Reihen haben Vorrang vor allem anderen; die Hand bleibt immer sichtbar. Größen über CSS Grid und
Container-Einheiten, Sicherheitsabstände über `env(safe-area-inset-*)`, nichts scrollt am Spieltisch.

**Verbindliche Vorlage:** [mockups/iphone.png](mockups/iphone.png), [mockups/ipad-quer.png](mockups/ipad-quer.png), [mockups/ipad-hoch.png](mockups/ipad-hoch.png),
[mockups/bausteine.png](mockups/bausteine.png); Markup und Maße in [mockups/quelle/](mockups/quelle/) (Dateien der
Entwurfsfläche, nicht direkt im Browser lauffähig).

| Layout | Bedingung (CSS) | Aufbau |
|---|---|---|
| **Querformat** (iPad, Desktop) | Standard | Bots als Leiste links, Reihen in der Mitte, Spielstand rechts; Hand in einer Reihe unten |
| **iPad hoch** | `orientation: portrait` und Breite ≥ 700 px | Bots als Leiste oben, Reihen darunter, Hand in zwei Reihen zu 5 |
| **iPhone hoch** | `orientation: portrait` und Breite < 700 px | Bots als kompakte Leiste oben, Reihen über die volle Breite, Hand in zwei Reihen zu 5 |
| **iPhone quer** | `orientation: landscape` und Höhe < 500 px | Info und Bots als eine Zeile oben, Reihen links, Hand rechts in zwei Reihen zu 5 |

- **Installierte iPad-App:** iPadOS legt die Statusleiste über die Seite und verwischt auch den Streifen darunter. Die
  Titelzeile beginnt dort deshalb 25 px unter der Statusleiste (`env(safe-area-inset-top) + 25px`, wie in Augur). Der Tisch gleicht die
  fehlende Höhe durch kleinere Karten aus. Im Browser und auf dem iPhone gilt nur der Sicherheitsabstand.
  Hinter der Statusleiste liegt ein dunkleres Blau (`--bar`, `#3B7288`), damit Uhrzeit und Akkustand lesbar bleiben.
- Bezugsgröße iPad: iPad Air 4 (10,9 Zoll), 1180 × 820 und 820 × 1180.
- Karten in den Reihen dürfen flacher sein als Handkarten (**kompakte Kartenform**), damit vier Reihen in die Höhe
  passen. Zahl und Wespenzahl bleiben vollständig sichtbar, Karten in Reihen überlappen nicht.
- Bezugsgrößen iPhone (6,1 Zoll, kleinste unterstützte Größe): hoch 390 × 664 (Safari) und 390 × 844 (App); quer 750 × 342
  (Safari) und 844 × 390 (App).
- Kartenbreiten im Mockup (Reihe / Hand / Stichzähler), in px: iPhone hoch 390 × 664: 58 / 57 / 38; iPhone quer 844 × 390:
  56 / 66 / 38; iPhone quer 750 × 342: 47 / 70 / 34; iPad quer 1180 × 820: 100 / 98 / 60; iPad hoch 820 × 1180: 110 / 104 / 66.
- Schrift mindestens 11 px, Knöpfe mindestens 44 × 44 px, antippbare Reihen über die ganze Zeile.

### 5.5 Kartengestaltung

- **Zwei Formate:** Handkarte 100 : 140, Reihenkarte 100 : 116. Weiße Karte mit dünnem dunklem Rahmen und runden Ecken.
- **Zahl** groß links oben, in der **Ziffernform der Augur-Karten**; die Pfade für 0 und 1 lassen sich aus dem Eckzeichen „10“
  ableiten. Es gibt **keine gedrehte zweite Zahl**, sonst wären etwa 66 und 99 verwechselbar.
- **Darunter** 1, 2, 3, 5 oder 7 kleine Wespen. Pik, Herz, Karo und Kreuz kommen nicht vor.
- **Wespe:** eigene Zeichnung als SVG, Aufsicht, gelb-schwarz gestreift, Flügel hellblau (Pfade in
  `mockups/quelle/Karte.dc.html`).
- **Gefahrenfarbe** als Kartengrund; sie wiederholt nur die Wespenzahl und ist nie die einzige Information:

  | Wespen | 1 | 2 | 3 | 5 | 7 |
  |---|---|---|---|---|---|
  | Grund | `#FFFFFF` | `#FFF6D2` | `#FFEBA3` | `#FFD0A0` | `#FF9E80` |

- **Rückseite:** Wabenmuster auf hellem Gelb.
- Alle Karten werden in `js/cardart.js` erzeugt, ohne DOM und ohne Bilddateien; `aria-label` „Karte 55, 7 Wespen“.

### 5.6 Gestaltung „Sommertag“

Leitidee: Wespen am Gartentisch im Sommer. Hell, viel Luft, flache Flächen ohne Schatten, kein Filz und kein Gold. Ein Thema in
Release 1, als CSS-Variablen in `css/themes.css`:

| Variable | Rolle | Wert |
|---|---|---|
| `--bg` | Himmel, Grund | `#D3EAF3` |
| `--panel` | Reihen, Plätze, Tafeln | `#EEF7FA` |
| `--line` | leere Plätze, Trennlinien | `#C3DCE6` |
| `--text` / `--muted` | Text / Beschriftungen | `#2B2A33` / `#3F4F59` |
| `--wasp` | Wespengelb, Stichzähler der vollen Reihe | `#FFC21F` |
| `--warn` | Fläche der vollen Reihe | `#FFE48F` |
| `--action` / `--status` | wählbare Reihe / Statuszeile | `#1F7A55` / `#17603F` |

Überschriften in **Baloo 2** Bold (SIL OFL, mit ausgeliefert), sonst Systemschrift. Wespe als App-Icon, Waben für Rückseite und
Stichzähler. Kontraste nach WCAG AA.

### 5.7 Sprache

Alle Texte in `js/i18n.js` (de/en), Startsprache = Gerätesprache. Der Titel lautet deutsch „6 Wespen sind zu
viel“, englisch „6 Wasps Are Too Many“; App-Name und Icon-Text („6 Wespen“) bleiben gleich.

| Deutsch | Englisch |
|---|---|
| Stich / Stiche | sting / stings |
| Wespennest | wasps' nest |
| Reihe | row |
| Runde / Durchgang | turn / round |

### 5.8 Hilfe mit den Spielregeln

Regeltext in eigenen Worten, nicht aus der Referenz übernommen, mit eigenen Beispielen (3.7) und kleinen Kartenbildern. Textvorlage
`design/spielregeln.md` und `design/rules-en.md`; `npm run build:rules` erzeugt daraus `js/rules-text.js`. Jedes Beispiel zeigt Vorher,
Gespielt und Nachher und wird im Test mit den Regeln des Spiels nachgerechnet. Öffnen über ?-Symbol oder
Taste H; das Spiel wartet, solange die Hilfe offen ist.

## 6. Persistenz

- Einstellungen, laufendes Spiel (vollständiger Zustand mit Seed und Zufallsstand) und Ergebnisse in `localStorage`, Präfix
  `wespen.`. Funktioniert auch, wenn `localStorage` fehlt oder wirft.
- Gespeichert wird nach jeder Zustandsänderung. Nach dem Laden geht es an derselben Stelle weiter; auch mitten im Anlegen
  und bei offener Reihenwahl.
- Eine einmal gespielte Karte bleibt gespielt: Neuladen nach dem Aufdecken erlaubt keine andere Wahl.

## 7. Technische Anforderungen

- **Sprache:** ES-Module, JSDoc-Typen, `tsc --noEmit` mit `checkJs` und `strict`. Kein Framework, kein Build-Schritt.
- **Zustandsmaschine** (`js/state.js`, ohne DOM und Timer):

  | Phase | Erwartet | Danach |
  |---|---|---|
  | `DEAL` | weiter | `CHOOSE` |
  | `CHOOSE` | je Spieler eine Karte, in beliebiger Reihenfolge | `PLACE`, sobald alle gewählt haben |
  | `PLACE` | weiter (legt genau eine Karte an) | `PLACE`, `CHOOSE_ROW`, `CHOOSE` oder `ROUND_DONE` |
  | `CHOOSE_ROW` | Reihenwahl des betroffenen Spielers | `PLACE`, `CHOOSE` oder `ROUND_DONE` |
  | `ROUND_DONE` | weiter | `DEAL` oder `GAME_OVER` |

  Jeder Anlegeschritt liefert ein Ereignis (Spieler, Karte, Reihe, genommene Karten, Stiche), aus dem die Ansicht die
  Animation ableitet. Die Ansicht enthält keine Regeln.
- **Spielerzahl:** Regeln, Zustand und Bots leiten sie aus dem Zustand ab (keine Konstante), damit 3 und 5 Spieler später ohne Umbau
  der Logik möglich sind. Oberfläche und Einstellungen kennen in Release 1 nur 4.
- **Aus Augur übernehmen** (Kopie, kein gemeinsames Paket): `bot-client.js`, `bot.worker.js`, Grundgerüst von `dialogs.js`,
  `controller.js` und `storage.js`, Ziffern aus `cardart.js`. **Neu:** `state.js`, `rules.js`,
  `deal.js`, `scoring.js`, `cards.js`, `view.js`, Simulation und Heuristik der Bots, Regeltexte.
- **PWA:** Manifest, Icons, Service Worker mit Precache und `VERSION` wie in der Vorlage.
- **Zufall:** geseedet (`js/rng.js`); `?seed=`, `?speed=slow|fast|instant` und `?auto` für Tests.
- **Tests:** Unit (`node --test`), E2E (Playwright: iPhone und iPad, jeweils hoch und quer, in WebKit; Desktop in Chromium),
  `retries: 0`, volle Suite auf GitHub Actions (`.github/workflows/wespen.yml`).
- **Hosting:** GitHub Pages aus `main`, Unterpfad `/niceties/Wespen/`.
- **Leistung:** bei „Schwer“ auf iPad (A14 oder neuer) und iPhone 13 höchstens etwa 0,5 s für alle Bots zusammen; Animationen flüssig
  während der Berechnung.

## 8. Herkunft und Lizenzen

- **Name (bekannter offener Punkt):** nicht auf Markenrechte geprüft. Vor einer kommerziellen Verwertung in DPMAregister und
  EUIPO/TMview prüfen. Im Spiel, Titel
  und in Begleittexten weder „6 nimmt!“ noch andere AMIGO-Begriffe, keine Hornochsen, keine AMIGO-Grafiken; Regeltext in eigenen Worten.
- **Eigene Zeichnungen:** Wespe, Waben, Kartenrahmen, Rückseite, Icon.
- **Fremde Ressourcen:** Ziffern auf Basis von RevK (Adrian Kennard, CC0, Nennung gewünscht), Schrift Baloo 2
  (SIL OFL 1.1). Alles in `assets/LICENSES.md` und unter „Credits“.

## 9. Weiterentwicklung

Ohne feste Reihenfolge: 3 und 5 Spieler; lokale Statistik (Spiele, Siege, mittlere Stiche); stärkere Bots mit Rückschlüssen auf
Gegnerhände; Töne (abschaltbar).

## 10. Akzeptanzkriterien

- Ein volles Spiel mit 4 Spielern läuft offline auf iPad, iPhone (hoch und quer) und Desktop.
- Alle Regeln aus 3 sind als Unit-Tests abgedeckt, einschließlich der Beispiele 3.7 und der Kartentabelle 3.2 (104 Karten,
  171 Stiche).
- In zufällig gespielten Partien existiert zu jedem Zeitpunkt jede ausgeteilte Karte genau einmal, und jede Reihe hat 1 bis 5
  Karten in aufsteigender Folge.
- Die Bot-Sicht enthält keine verdeckten Karten (4.2).
- H1 und H2 sind belegt (4.5).
- Nach einem Neuladen in jeder Phase geht das Spiel unverändert weiter.
- Mit 10 Handkarten ist auf 390 × 664 und 750 × 342 alles sichtbar und bedienbar, ohne zu scrollen.
- axe-Prüfung ohne Verstöße in allen Layouts; keine Netzwerkanfrage nach dem ersten Laden.

## 11. Quellen

- AMIGO: *6 nimmt!*, Spielregel Art.-Nr. 04910, Version 2.10 (PDF, vom Nutzer bereitgestellt; nicht im Repo).
- [PRD Augur](../../augur/design/augur-prd.md) und Code unter [augur/](../../augur/), Version 5.
- Adrian Kennard (RevK): SVG-Spielkarten, <https://www.me.uk/cards/>, CC0.
- Baloo 2 (Ek Type), Google Fonts, SIL OFL 1.1; Lizenztext beim Einbinden prüfen und nach `assets/` übernehmen.
