# 6 Wespen sind zu viel – Product Requirements Document

Stand: **Entwurf 1** · 2026-12-24 · noch nicht umgesetzt (im Ordner liegt das lauffähige Gerüst der Vorlage)

„6 Wespen sind zu viel“ ist ein Karten-Ablegespiel für den Browser: ein Mensch gegen zwei bis vier Bots. Alle
wählen gleichzeitig eine Karte, die Karten wandern der Größe nach an vier Reihen; wer die sechste Karte an eine
Reihe legt, nimmt die Reihe und kassiert Stiche. Statisches HTML, CSS und ES-Module ohne Server, offline-fähig,
installierbar als Homescreen-App. Technische Grundlage: [template-js-pwa](https://github.com/PeterWazinski/template-js-pwa)
und Module aus [Augur](../../augur/). Referenzregel: AMIGO, *6 nimmt!*, Art.-Nr. 04910.

Dieses Dokument beschreibt den **aktuellen Soll-Stand** und die geplante Weiterentwicklung, ohne
Entscheidungsgeschichte (die steht in Git). Umsetzung: [implementation.md](implementation.md). Annahmen, die der
Nutzer noch nicht bestätigt hat, stehen in Abschnitt 12.

---

## 1. Ziele und Nicht-Ziele

**Ziele**

- Regelkonform nach dem Grundspiel der Referenz.
- 3, 4 oder 5 Spieler (Mensch und 2 bis 4 Bots).
- Jeder Schritt am Tisch ist nachvollziehbar: Man sieht immer, warum welche Karte wohin kommt und wer eine Reihe nimmt.
- Eigenständige Gestaltung mit Wespen; Karten im Stil von Augur.
- Läuft nach dem ersten Laden offline; installierbar auf iPad und iPhone.
- Zwei Sprachen (Deutsch, Englisch), zwei Farbthemen.

**Nicht-Ziele**

- Keine Profivariante (reduzierter Kartensatz, offene Kartenauswahl) und keine weiteren Hausregeln.
- Nicht mehr als 5 und nicht weniger als 3 Spieler.
- Kein Mehrspieler, weder über das Netz noch an einem Gerät; keine Konten, kein Server, keine Bestenlisten.
- Keine Werbung, kein Tracking, keine Netzwerkanfragen nach dem ersten Laden (Repo-Regel).

## 2. Nutzer und Plattformen

| Punkt | Festlegung |
|---|---|
| Spieler | eine Person gegen 2, 3 oder 4 Bots |
| Geräte | iPad quer und hoch (Safari, Homescreen-App); iPhone hoch und quer; Desktop-Browser bis Full HD |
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
- Die übrigen Karten bleiben unbekannt und bis zum nächsten Durchgang aus dem Spiel: 70 bei 3, 60 bei 4,
  50 bei 5 Spielern.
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
| Spiel | Spielerzahl | 3 / 4 / 5 | 4 |
| Bots | Gegner | Leicht / Mittel / Schwer (4.3) | Mittel |
| | Tempo | langsam / normal / schnell (5.3) | normal |
| Allgemein | Farbthema | Navy / Dunkelgrün | Navy |
| | Sprache | Deutsch / English | Gerätesprache |

Spielerzahl und Gegner gelten ab dem nächsten Spiel; Tempo, Thema und Sprache sofort. Darunter „Credits“ (8) und klein
die Version.

## 4. Bots

### 4.1 Ziel

Drei Stärken, die sich messbar unterscheiden. Alle Parameter stehen als Daten in `js/bots/profiles.js`. Weil das
Grundspiel einen hohen Zufallsanteil hat, sind kleinere Abstände als bei Augur zu erwarten; sie werden über viele
Durchgänge gemessen (4.5), nicht am Einzelspiel.

### 4.2 Was ein Bot wissen darf

- **Sichtbar:** eigene Hand, die vier Reihen, alle bisher offen gespielten und genommenen Karten des Durchgangs, Stichzahlen und
  Spielstand aller Spieler.
- **Nicht sichtbar:** Hände der anderen, die beiseitegelegten Karten und **bereits gewählte, noch verdeckte Karten der
  laufenden Runde**. Die Bot-Sicht (`bots/view.js`) enthält diese Felder nicht; ein Unit-Test prüft das.
- Eine Bot-Entscheidung darf nicht von der Wahl des Menschen abhängen. Ihr Zufall wird aus Spiel-Seed,
  Durchgang, Runde und Platz abgeleitet (reproduzierbar, auch nach dem Laden).

### 4.3 Stärkestufen und Besetzung

| Stufe | Kartenwahl | Reihenwahl bei „Zu niedrig“ |
|---|---|---|
| Anfänger | Heuristik (4.4) mit einem Anteil zufälliger Züge | Reihe mit den wenigsten Stichen |
| Fortgeschritten | Monte-Carlo mit kleinem Budget | Reihe mit den wenigsten Stichen |
| Experte | Monte-Carlo mit großem Budget | Simulation über alle vier Reihen |

| Gegner | 2 Bots | 3 Bots | 4 Bots |
|---|---|---|---|
| Leicht | Anfänger, Anfänger | Anfänger, Anfänger, Fortgeschritten | Anfänger, Anfänger, Anfänger, Fortgeschritten |
| **Mittel** | Fortgeschritten, Experte | Anfänger, Fortgeschritten, Experte | Anfänger, Fortgeschritten, Fortgeschritten, Experte |
| Schwer | alle Experte | alle Experte | alle Experte |

Die Stufe steht am Platz hinter dem Namen („Bot 2 · Experte“).

### 4.4 Verfahren

- **Heuristik:** bewertet jede Handkarte gegen den aktuellen Tisch: Differenz zur Zielreihe, freie Plätze darin, Stiche
  der Reihe, Risiko durch Gegnerkarten zwischen Endkarte und eigener Karte.
- **Monte-Carlo (PIMC):** unbekannte Karten zufällig auf die Gegnerhände verteilen, eigene Karte ausprobieren, den
  Durchgang mit schneller Heuristik für alle zu Ende spielen; Auswahl über UCB. Aufbau wie `augur/js/bots/search/pimc.js`.
- **Bewertung:** eigene Stiche im Verhältnis zum Durchschnitt der Gegner, nicht nur absolut.
- Budget als **Zahl der Simulationen**, nicht als Zeit (gleiche Stärke auf jedem Gerät); Zeitgrenze 2 s nur als Schutz.
- Rückschlüsse aus dem Spielverhalten auf Gegnerhände, Baumsuche (IS-MCTS) und neuronale Verfahren gehören nicht zu
  Release 1.
- Die Suche läuft in einem Web Worker, mit Rückfall in den Seiten-Thread wie in Augur (`bot-client.js`).

### 4.5 Statistische Validierung

Simulator `tools/bot-eval.mjs` (Node, gleiche Module wie das Spiel, feste Seeds, Plätze rotiert). Messgröße: Stiche je
Durchgang. Niveau 1 %, je Vergleich mindestens 2000 Durchgänge, bei 4 Spielern:

- **H1** Experte erhält im Mittel weniger Stiche als Fortgeschritten, Fortgeschritten weniger als Anfänger.
- **H2** Jede Stufe erhält weniger Stiche als ein Bot, der rein zufällig spielt.
- **H3** H1 gilt der Richtung nach auch bei 3 und bei 5 Spielern.

Lässt sich H1 nicht belegen, werden die Parameter angepasst oder zwei Stufen zusammengelegt. Die langen Läufe sind nicht Teil der
Tests; ein kurzer geseedeter Unit-Test prüft nur, dass der Simulator läuft.

## 5. Bedienoberfläche

### 5.1 Elemente des Spieltischs

- **Titelzeile:** Wespen-Wappen und Titel; rechts Regeln und Einstellungen. Auf dem iPhone Kurztitel „6 Wespen“.
- **Info:** „Durchgang 2 · Runde 4 / 10“ und Statuszeile („Wähle eine Karte“, „Bots überlegen“, „Bot 2 nimmt Reihe 3“,
  „Wähle eine Reihe“).
- **Vier Reihen** untereinander, je 5 Kartenplätze und ein optisch abgesetzter **sechster Platz als Warnfeld**. Am Ende jeder Reihe
  steht ihre Stichsumme. Reihen mit 5 Karten sind hervorgehoben.
- **Plätze der Bots:** Name, Stufe, Stiche in diesem Durchgang, Spielstand und die Karte der laufenden Runde
  (verdeckt, dann offen). Aufbau für 2, 3 und 4 Bots ohne eigene Layouts.
- **Eigener Platz:** Stiche in diesem Durchgang und Spielstand.
- **Hand:** bis 10 Karten, aufsteigend sortiert, alle spielbar.
- **Dialoge:** Durchgangsende, Spielende, Spielstand (je Durchgang), Einstellungen, Regeln, „Spiel läuft – fortsetzen oder neu?“.

### 5.2 Ablauf einer Runde

1. Der Mensch tippt eine Karte an; sie ist damit gespielt (ein Tipp, wie in Augur). Die Bots rechnen bereits währenddessen.
2. Alle Karten der Runde liegen verdeckt an den Plätzen und werden gemeinsam aufgedeckt.
3. Die Karten wandern einzeln in aufsteigender Reihenfolge an ihre Reihe. Die nächste Karte und ihre Zielreihe sind
   vorher kurz markiert.
4. Bei „Volle Reihe“ und „Zu niedrig“ fliegen die Karten der Reihe zum Platz des Spielers, dort steigt die Stichzahl
   („+8“).
5. Ist die Karte des Menschen zu niedrig, sind alle vier Reihen antippbar und zeigen ihre Stichsumme. Eine Vorauswahl
   gibt es nicht.

### 5.3 Tempo und Animation

| Schritt | langsam | normal | schnell |
|---|---|---|---|
| Aufdecken bis zur ersten Karte | 1,5 s | 0,8 s | 0,3 s |
| je angelegter Karte | 1,4 s | 0,8 s | 0,3 s |
| Zuschlag, wenn eine Reihe genommen wird | 1,2 s | 0,8 s | 0,3 s |

Die Werte sind Startwerte und werden nach dem ersten Probespiel angepasst. Ein Tipp auf den Tisch beendet die laufende
Animation und zeigt sofort das Ergebnis der Runde, hält aber an, wenn der Mensch eine Reihe wählen muss.
`prefers-reduced-motion` ersetzt Bewegungen durch kurzes Ein- und Ausblenden.

### 5.4 Layout

Die Reihen haben Vorrang vor allem anderen; die Hand bleibt immer sichtbar. Größen über CSS Grid und
Container-Einheiten, Sicherheitsabstände über `env(safe-area-inset-*)`, nichts scrollt am Spieltisch.

| Layout | Bedingung (CSS) | Aufbau |
|---|---|---|
| **Querformat** (iPad, Desktop) | Standard | Bots als Leiste links, Reihen in der Mitte, Spielstand rechts; Hand in einer Reihe unten |
| **iPad hoch** | `orientation: portrait` und Breite ≥ 700 px | Bots als Leiste oben, Reihen darunter, Hand in einer Reihe oder zwei Reihen zu 5 |
| **iPhone hoch** | `orientation: portrait` und Breite < 700 px | Bots als kompakte Leiste oben (bis 4 nebeneinander), Reihen über die volle Breite, Hand in zwei Reihen zu 5 |
| **iPhone quer** | `orientation: landscape` und Höhe < 500 px | Info und Bots als eine Zeile oben, Reihen links, Hand rechts in zwei Reihen zu 5 |

- Karten in den Reihen dürfen flacher sein als Handkarten (**kompakte Kartenform**), damit vier Reihen in die Höhe
  passen. Zahl und Wespenzahl bleiben vollständig sichtbar, Karten in Reihen überlappen nicht.
- Bezugsgrößen iPhone: hoch 390 × 664, 390 × 844, 375 × 553; quer 844 × 390, 667 × 375. Auf 375 × 553 dürfen Handkarten
  einander überlappen.
- Schrift mindestens 10 px, Knöpfe mindestens 44 × 44 px, antippbare Reihen über die ganze Zeile.

### 5.5 Kartengestaltung

- Rahmen, Eckenradius und Strichstärken wie die Augur-Karten; Zahlen in der **Ziffernform der Augur-Karten**. Von
  dort gibt es 2–9; 0 und 1 werden als eigene Pfade im selben Stil ergänzt.
- **Zahl** links oben und gedreht rechts unten, dazu groß lesbar in der kompakten Form. Dreistellige Zahlen
  (100–104) werden schmaler gesetzt.
- **Mitte:** 1, 2, 3, 5 oder 7 kleine Wespen, angeordnet wie die Zeichen eines Kartenblatts. Pik, Herz, Karo und Kreuz kommen
  nicht vor.
- **Wespe:** eigene Zeichnung als SVG, Aufsicht, gelb-schwarz gestreift, Flügel hell; bei 10 px Breite noch als Wespe
  erkennbar.
- **Gefahrenfarbe:** Kartengrund oder Rahmen in fünf Stufen von hell (1 Wespe) bis kräftig (7 Wespen). Die Farbe wiederholt nur, was die
  Wespenzahl zeigt; sie ist nie die einzige Information.
- **Rückseite:** eigenes Motiv aus Waben, in den Farben des Themas.
- Alle Karten werden in `js/cardart.js` erzeugt, ohne DOM und ohne Bilddateien; `aria-label` „Karte 55, 7 Wespen“.

### 5.6 Farbthemen und Schmuck

Navy und Dunkelgrün mit den Farbwerten aus Augur (PRD Augur 5.3), als CSS-Variablen in `css/themes.css`. Titelschrift Cormorant
SC Bold wie in Augur. Wespe als Wappen und App-Icon, Waben als zurückhaltendes Tischmuster. Schmuck nur dort, wo er
keine Information verdeckt.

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
`design/spielregeln.md` und `design/rules-en.md`, im Spiel als Daten in `js/rules-text.js`. Öffnen über ?-Symbol oder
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
- **Spielerzahl** ist überall ein Wert des Zustands, keine Konstante.
- **Aus Augur übernehmen** (Kopie, kein gemeinsames Paket): `bot-client.js`, `bot.worker.js`, Grundgerüst von `dialogs.js`,
  `controller.js` und `storage.js`, Kartenrahmen und Ziffern aus `cardart.js`, Schrift. **Neu:** `state.js`, `rules.js`,
  `deal.js`, `scoring.js`, `cards.js`, `view.js`, Simulation und Heuristik der Bots, Regeltexte.
- **PWA:** Manifest, Icons, Service Worker mit Precache und `VERSION` wie in der Vorlage.
- **Zufall:** geseedet (`js/rng.js`); `?seed=`, `?players=` und `?speed=instant` für Tests.
- **Tests:** Unit (`node --test`), E2E (Playwright: iPhone und iPad, jeweils hoch und quer, in WebKit; Desktop in Chromium),
  `retries: 0`, volle Suite auf GitHub Actions (`.github/workflows/wespen.yml`).
- **Hosting:** GitHub Pages aus `main`, Unterpfad `/niceties/Wespen/`.
- **Leistung:** Experten-Zug auf dem iPad (A14 oder neuer) höchstens etwa 1 s für alle Bots zusammen; Animationen flüssig
  während der Berechnung.

## 8. Herkunft und Lizenzen

- **Name:** Vor einer breiteren Veröffentlichung in DPMAregister und EUIPO/TMview prüfen (bisher nicht geprüft). Im Spiel, Titel
  und in Begleittexten weder „6 nimmt!“ noch andere AMIGO-Begriffe, keine Hornochsen, keine AMIGO-Grafiken; Regeltext in eigenen Worten.
- **Eigene Zeichnungen:** Wespe, Waben, Rückseite, Icon, Ziffern 0 und 1.
- **Fremde Ressourcen:** Kartenrahmen und Ziffern auf Basis von RevK (Adrian Kennard, CC0, Nennung gewünscht), Schrift Cormorant SC
  (SIL OFL 1.1). Alles in `assets/LICENSES.md` und unter „Credits“.

## 9. Weiterentwicklung

Ohne feste Reihenfolge: lokale Statistik (Spiele, Siege, mittlere Stiche); stärkere Bots mit Rückschlüssen auf
Gegnerhände; Töne (abschaltbar).

## 10. Akzeptanzkriterien

- Ein volles Spiel mit 3, 4 und 5 Spielern läuft offline auf iPad, iPhone (hoch und quer) und Desktop.
- Alle Regeln aus 3 sind als Unit-Tests abgedeckt, einschließlich der Beispiele 3.7 und der Kartentabelle 3.2 (104 Karten,
  171 Stiche).
- In zufällig gespielten Partien sind zu jedem Zeitpunkt alle 104 Karten genau einmal vorhanden, und jede Reihe hat 1 bis 5
  Karten in aufsteigender Folge.
- Die Bot-Sicht enthält keine verdeckten Karten (4.2).
- H1 bis H3 sind belegt (4.5).
- Nach einem Neuladen in jeder Phase geht das Spiel unverändert weiter.
- Bei 5 Spielern ist auf 375 × 553 und 667 × 375 alles sichtbar und bedienbar, ohne zu scrollen.
- axe-Prüfung ohne Verstöße in allen Layouts und beiden Themen; keine Netzwerkanfrage nach dem ersten Laden.

## 11. Quellen

- AMIGO: *6 nimmt!*, Spielregel Art.-Nr. 04910, Version 2.10 (PDF, vom Nutzer bereitgestellt; nicht im Repo).
- [PRD Augur](../../augur/design/augur-prd.md) und Code unter [augur/](../../augur/), Version 5.
- Adrian Kennard (RevK): SVG-Spielkarten, <https://www.me.uk/cards/>, CC0.

## 12. Offene Fragen

Die Vorschläge sind oben bereits eingearbeitet.

| Nr. | Frage | Vorschlag |
|---|---|---|
| F1 | Spielende fest bei 66 Stichen oder zusätzlich eine kurze Partie? | fest 66 |
| F2 | Karte mit einem Tipp spielen oder erst auswählen, dann bestätigen? | ein Tipp, wie in Augur |
| F3 | Heißen die Minuspunkte „Stiche“? | ja |
| F4 | Stichsumme je Reihe ständig anzeigen oder selbst zählen lassen? | ständig anzeigen |
| F5 | Farbthemen aus Augur oder ein eigenes Wespen-Thema? | zunächst wie Augur |

Beantwortete Fragen werden in die Abschnitte oben eingearbeitet und hier gelöscht.
