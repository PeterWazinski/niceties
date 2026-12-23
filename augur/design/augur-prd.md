# Augur – Product Requirements Document

Status: **Entwurf 13** · 2026-12-23 (iPhone im Querformat eingeplant; keine offenen Fragen) · Name: **Augur** (bis Entwurf 3 Arbeitstitel „Lizard“)

Augur ist ein Stichspiel mit Vorhersage für den Browser: ein Mensch gegen drei Bots. Es ist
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
- Zwei Sprachen (Englisch, Deutsch), zwei Farbthemen.

**Nicht-Ziele**

- Kein Mehrspieler-Modus über das Netz, keine Konten, kein Server, keine Bestenlisten im Netz.
- Keine Werbung, kein Tracking, keine Netzwerkanfragen nach dem ersten Laden (Repo-Regel).
- Keine Erweiterung „Das Schwarze Auge“ (Sonderkarte aus der Referenzregel).
- Kein iPhone-Hochformat in Release 1 (optional später, siehe 10). Das iPhone im Querformat kommt mit Version 4
  (5.2, F27).

## 2. Nutzer und Plattformen

| Punkt | Festlegung |
|---|---|
| Spieler | fest 4: eine Person gegen 3 Bots (Entscheidung 2026-12-19) |
| Geräte Release 1 | iPad (10–11", Querformat, Safari bzw. Homescreen-App); Laptop/Desktop mit 1920 × 1080 (Chrome, Edge, Firefox, Safari); ab Version 4 iPhone im Querformat (F27) |
| Eingabe | Touch zuerst (Tippen); Maus; Tastenkürzel am Desktop (N = neues Spiel, S = Einstellungen, wie im Original) |
| Netz | nur beim ersten Laden |
| Entwicklung | Konzeption auf dem iPad, Implementierung auf einem Windows-Laptop |

## 3. Spielregeln

Referenz ist die AMIGO-Regel 02454. Spalte „Augur“ nennt die Voreinstellung; „Einstellung“ heißt: in den
Einstellungen umschaltbar.

### 3.1 Überblick: Referenz, bisherige App, Augur

| Regelpunkt | Referenzregel (AMIGO 02454) | Bisherige Wizard-App | Augur |
|---|---|---|---|
| Kartensatz | 52 Zahlenkarten 1–13 in vier Farben (Gelb, Rot, Grün, Blau), 4 Zauberer, 4 Narren | französisches Blatt 2–A (♣♦♥♠), 4 Zauberer, 4 Narren | zweifarbiges französisches Blatt 2–10, B, D, K, Ass; 4 Zauberer, 4 Narren (5.4, Entscheidung F1) |
| Rundenzahl | 3 Spieler 20, 4 Spieler 15, 5 Spieler 12, 6 Spieler 10 | einstellbar 3/10/15, Standard 10 bei 4 Spielern | Einstellung 3 / 10 / 15 Runden, Standard 10 |
| Austeilen | Runde n: n Karten je Spieler; Geber wechselt im Uhrzeigersinn | wie Referenz; erster Geber zufällig | wie Referenz |
| Trumpf | oberste Restkarte: Zahlenkarte → ihre Farbe; Narr → kein Trumpf; letzte Runde → kein Trumpf | letzte Runde des Spiels immer ohne Trumpf, auch bei 3 oder 10 Runden | wie bisher: die letzte Runde des Spiels ist immer ohne Trumpf, auch bei 3 oder 10 Runden (Entscheidung F12); bei 15 Runden deckt sich das mit der Referenz |
| Zauberer als Trumpfkarte | Geber sieht seine Karten an und bestimmt die Trumpffarbe | Trumpf = häufigste Farbe in der Hand des Gebers, automatisch, auch beim Menschen | Geber bestimmt; ist der Mensch Geber, wählt er in einem Dialog (3.3) |
| Ansage | links vom Geber beginnend reihum; keine Einschränkung | letzter Bieter darf die Summe nicht auf die Stichzahl bringen | Einstellung „Geberregel“ (3.4) |
| Erster Stich | Spieler links vom Geber spielt aus | wie Referenz | wie Referenz |
| Bedienen | Farbe der ersten Zahlenkarte bedienen, wenn möglich; Zauberer und Narr immer erlaubt | wie Referenz | wie Referenz |
| Narr zuerst | Bedienfarbe setzt die erste Zahlenkarte; folgt zuerst ein Zauberer, ist der Stich frei | wie Referenz (Zahlenkarte); nach Zauberer siehe nächste Zeile | wie Referenz |
| Zauberer zuerst | alle weiteren Karten frei, der Stich geht an den ersten Zauberer | die erste Zahlenkarte nach dem Zauberer setzt trotzdem die Bedienfarbe | Einstellung „Zauberer zuerst“, Voreinstellung wie bisherige App (3.5) |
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
  mit der höheren Summe der Kartenwerte, dann eine feste Reihenfolge. Höhere Stärkestufen dürfen eine
  bessere Bewertung nutzen (4.2).
- **Mensch als Geber:** Ein Dialog zeigt die eigene Hand und vier Schaltflächen (je Farbe ein Symbol).
  Erst nach der Wahl beginnt die Ansage. Kein Abbrechen, keine Zeitbegrenzung.
- Die Anzeige „Trumpf“ zeigt den Zauberer und daneben die gewählte Farbe.

**Aufwand (Einschätzung):** gering. Benötigt werden ein Dialog nach dem Muster des Ansagedialogs, ein
zusätzlicher Zustand `CHOOSING_TRUMP` in der Ablaufsteuerung und ein bis zwei E2E-Tests mit einem Seed,
bei dem ein Zauberer aufgedeckt wird. Etwa 2–4 Stunden. Das bisherige Vorgehen (automatische Wahl) ist
damit nicht mehr nötig. Die Alternative „zweite zufällige Karte bestimmt den Trumpf“ entfällt
(Entscheidung F3).

### 3.4 Ansage und Geberregel

- Reihenfolge: links vom Geber beginnend im Uhrzeigersinn; der Geber sagt zuletzt an.
- Erlaubt sind 0 bis n Stiche (n = Kartenzahl der Runde).
- **Einstellung „Geberregel“** (betrifft nur den letzten Bieter):
  - *Aus (Referenzregel):* keine Einschränkung.
  - *An (verbreitete Hausregel):* Der letzte Bieter darf keine Zahl ansagen, durch die die Summe aller
    Ansagen genau der Stichzahl entspricht. Der verbotene Wert ist in der Auswahl nicht wählbar und mit
    kurzem Hinweis gekennzeichnet.
- Voreinstellung: **an**, abschaltbar (Entscheidung F4).
- Der Ansagedialog zeigt die bisherigen Ansagen und die eigene Position in der Reihenfolge. **Keine Summe**
  der bisherigen Ansagen im Dialog (Anmerkung 2026-12-23); der gesperrte Wert der Geberregel bleibt mit
  Hinweis gekennzeichnet.
- Geber des ersten Spiels: zufällig (3.1); damit sagt der Mensch in Runde 1 mal als Erster, mal als Letzter
  an. Wer Geber ist, zeigt ein Abzeichen am Platz (F21: kein Fehler, erledigt).

### 3.5 Ausspielen und Bedienen

- Wer am Zug ist, sieht nur die erlaubten Karten hervorgehoben; nicht erlaubte Karten sind gedimmt. Ein
  Tipp auf eine nicht erlaubte Karte zeigt einen kurzen Hinweis („Farbe bedienen“).
- **Einstellung „Zauberer zuerst“:**
  - *Nächste Farbkarte bestimmt (Hausregel, Voreinstellung – Entscheidung F13):* Die erste Zahlenkarte
    nach dem Zauberer setzt die Bedienfarbe für die folgenden Spieler. Der Stich geht trotzdem an den
    Zauberer.
  - *Frei (Referenzregel):* Nach einem Zauberer als erster Karte (auch nach führenden Narren) sind alle
    weiteren Karten frei.
- „Narr zuerst“ gilt immer wie in der Referenz.
- Die Anzeige „Angespielte Farbe“ zeigt die aktuelle Bedienfarbe oder „frei“.

### 3.6 Erste Runde als „Stirnrunde“ (Variante)

**Umgesetzt in Phase 13** (Planung F5: letzte Entwicklungsphase von Release 1). Die ursprüngliche Planung:

**Planung (Entscheidung F5):** Release 1 setzt zunächst die erste Runde wie jede andere Runde um
(bisheriges Verhalten). Die Stirnrunde kommt als Feature in der **letzten Entwicklungsphase** von
Release 1.

Die Referenzregel 02454 enthält **keine** Sonderregel für die erste Runde. Die beschriebene Variante (jeder
sieht die Karten der anderen, aber nicht die eigene, und sagt dann an) ist eine verbreitete Zusatzregel.
Augur bietet sie als **Einstellung „Stirnrunde“** an, Voreinstellung *an* (bis Version 2: *aus*).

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

Bis zur letzten Phase gilt: Runde 1 wie jede andere Runde.

### 3.7 Wertung und Spielende

Wie Referenz (3.1). Nach jeder Runde ein Dialog mit Ansage, Stichen und Punkten aller Spieler; nach der
letzten Runde ein Spielende-Dialog mit Rangliste (gleiche Punkte = gleicher Platz) und den Schaltflächen
„Neues Spiel“ und „Ende“.

### 3.8 Einstellungen (Übersicht)

| Einstellung | Werte | Voreinstellung |
|---|---|---|
| Rundenzahl | 3 / 10 / 15 (3 dient v. a. manuellen Tests des Spielendes) | 10 |
| Gegner | Leicht / Mittel / Schwer (legt die Besetzung fest, 4.3) | Mittel |
| Geberregel | an / aus | an |
| Zauberer zuerst | nächste Farbkarte bestimmt / frei | nächste Farbkarte bestimmt |
| Stirnrunde (3.6) | an / aus | an |
| Bot-Tempo | langsam / normal / schnell (Pause zwischen Bot-Zügen) | normal (ca. 1 s wie bisher) |
| Farbthema | Navy / Dunkelgrün | Navy |
| Credits (nur Anzeige) | Nennung der verwendeten fremden Ressourcen und ihrer Lizenzen (9.2) | – |
| Sprache | Deutsch / English | Gerätesprache |

Regeländerungen gelten ab dem nächsten Spiel; Thema, Sprache und Tempo sofort.

Der Dialog gruppiert die Einstellungen: **Allgemein** (Rundenzahl, Farbthema, Sprache), **Hausregeln**
(Geberregel, Zauberer zuerst, Stirnrunde), **Bots** (Stärke, Tempo). Die letzte Zeile nennt klein die
Version („Augur Version 3“, dieselbe Nummer wie `VERSION` in `sw.js`). Mit Maus (Desktop) ist die Schrift
in Einstellungen und Regeln 2 pt kleiner als die Grundschrift.

## 4. Bots

### 4.1 Ziel

Gegner sollen verschieden spielen, damit Partien abwechslungsreich sind. Ihre Stärke lässt sich in den
Einstellungen auf drei Stufen setzen; die Feinheiten jeder Stufe stehen in einer Konfiguration und lassen
sich ohne Code-Änderung anpassen. Auf der Stufe „Anfänger“ sollen Einsteiger realistisch gewinnen können.

### 4.2 Fähigkeitsmodell

Ein Bot-Profil ist ein reines Datenobjekt (JSON-artig, in `js/config.js` bzw. `js/bots/profiles.js`). Die
Stärke ergibt sich aus wenigen, voneinander unabhängigen Stellschrauben:

| Parameter | Wirkung | Spanne |
|---|---|---|
| `bid.method` | `heuristic` (Handbewertung wie bisher) oder `simulate`: für jeden möglichen Ansagewert viele Stichprobenwelten durchspielen und den Wert mit der besten erwarteten Punktzahl wählen | – |
| `bid.bias`, `bid.noise` | systematische und zufällige Abweichung der Ansage | z. B. −0,5…+0,5 / 0…1 |
| `play.method` | `heuristic` oder `montecarlo` | – |
| `play.algorithm` | Suchverfahren bei `montecarlo`, austauschbar (4.6): `A` Basis (Port), `B` A + Inferenz, `C` B + exakte Endspielsuche, `D` IS-MCTS | – |
| `play.endgameCards` | ab dieser Kartenzahl je Hand rechnet Variante C jede Stichprobenwelt exakt durch statt mit Rollouts | 0…6 (Wert nach Messung auf dem iPad) |
| `play.rollouts` | Simulationen pro Zug (**Anzahl, nicht Millisekunden**, damit die Stärke auf iPad und Laptop gleich ist) | 0…5000 |
| `play.exploration` | UCB-Konstante | 0,7…2,0 |
| `play.inference` | Nutzung von Wissen über Gegnerhände: `none`, `voids` (Fehlfarben aus nicht bedienten Stichen), `voids+bids` | – |
| `play.mistakeRate` | Anteil der Züge, in denen der Bot statt des besten einen zufälligen erlaubten Zug spielt | 0…0,3 |
| `play.style` | Ausrichtung der Heuristik: vorsichtig / ausgewogen / angriffslustig | – |
| `trump.method` | Trumpfwahl als Geber: `count` oder `evaluate` | – |

Die Suche läuft in einem Web Worker; die Oberfläche bleibt bedienbar. Eine Obergrenze in Millisekunden
schützt nur vor Ausreißern auf langsamen Geräten.

### 4.3 Stärkestufen (Entscheidung F8)

Es gibt drei **Bot-Typen mit fester Stärke**: Anfänger, Fortgeschritten, Experte. Die Einstellung
**„Gegner“** legt nur fest, welche drei mitspielen (Entscheidung 2026-12-21). Die Stärke steht am Tisch
hinter dem Namen („Bot 3 · Experte“), die Besetzung unter der Auswahl im Einstellungsdialog.

| Gegner | Bot 1 (links) | Bot 2 (oben) | Bot 3 (rechts) |
|---|---|---|---|
| Leicht | Anfänger | Anfänger | Fortgeschritten |
| **Mittel** (Voreinstellung) | Anfänger | Fortgeschritten | Experte |
| Schwer | Experte | Experte | Experte |

Jeder Typ ist in `bots/profiles.js` als Parametersatz nach 4.2 hinterlegt. Ausgangswerte, die die
statistische Validierung (4.5) später feinjustiert:

| Stufe | Ansage | Spiel | Gedacht für |
|---|---|---|---|
| Anfänger | Heuristik, hohes Rauschen | Heuristik, `mistakeRate` 0,2–0,25 | Einsteiger, Kinder |
| Fortgeschritten | Heuristik, geringes Rauschen | Monte-Carlo, Variante D, nur **20 Rollouts**, Fehlfarben (Mitte zwischen Anfänger und Experte, siehe Entscheidung 2026-12-20 „Stufenabstand“) | Gelegenheitsspieler, Standard |
| Experte | Simulation | Monte-Carlo, Variante D (H8, 4.6), ca. 4000 Rollouts, Fehlfarben + Ansagen | Herausforderung |

**Keine Spielstile am Tisch** (ersetzt F14): Alle Bots spielen „ausgewogen“. Die Stile hießen für den
Spieler nach Stärke, waren aber keine; im Simulator war „angriffslustig“ bei Anfänger und Fortgeschritten
sogar schwächer. `play.style` bleibt nur für den Simulator erhalten.

### 4.4 Übernahme aus dem Python-Code und Korrekturen

Der Port baut die Logik aus `bots/` nach und korrigiert dabei bekannte Schwächen (Details:
[Analyse-Dokument](https://claude.ai/artifact/1LqVdvPD8th6teQ3xM8TCd), privat):

1. Eindeutige Karten-IDs. Bisher entfernte die Determinisierung alle vier Zauberer bzw. Narren aus dem
   Pool, sobald der Bot einen davon hielt oder sah.
2. Fehlfarben- und Ansage-Inferenz tatsächlich nutzen (bisher konfiguriert, aber nicht verdrahtet).
3. Suchtiefe: Der bisherige Baum blieb faktisch eine Ebene tief (UCB über die eigenen Karten plus
   Rollouts). Das ist im Kern „Perfect Information Monte Carlo“ (PIMC) und wird als Variante A übernommen;
   die Verbesserungen und Alternativen stehen in 4.6.
4. Belohnung: wahlweise binär (Ansage getroffen) wie bisher oder punktebasiert.
5. Rundenende über die Anzahl gespielter Stiche, nicht über den bisherigen fehlerhaften Vergleich.
6. Alle Zufallszahlen über einen geseedeten Zufallsgenerator (auch die Ansage-Risikokomponente, bisher
   ungeseedet), damit Tests reproduzierbar sind.

**Am laufenden Code geprüft** (2026-12-20, [probe_bots.py](../tools/reference/probe_bots.py), Wizard
`3f34050`): Punkt 1 bestätigt – hält der Bot einen Zauberer bzw. Narren, bekommen die Gegner in 2000
Stichprobenwelten keinen einzigen. Punkt 3 bestätigt – nach 2000 Simulationen ist der Baum eine Ebene tief.

**Messbarkeit:** siehe 4.5.

### 4.5 Statistische Validierung der Stufen und Stile

Wie in der Python-Version wird mit langen Simulationsläufen geprüft, ob Stufen und Stile die
beabsichtigten Eigenschaften tatsächlich zeigen.

**Vorbild in der Python-App:** `docs/bot_eval.ipynb` (34 Zellen) nutzt `run_tournament` aus
`tests/core/test_bot_performance.py`: 100 Spiele je Konfiguration (zusätzlich ein Lauf mit 15 Runden),
jedes Profil auf jeder Sitzposition, Auswertung von Siegquote, Durchschnittspunkten, Streuung,
Durchschnittsplatz und Ansageverhalten; Signifikanz mit Zwei-Stichproben-t-Test (Punkte) und
Chi-Quadrat-Test (Siege). `scripts/evaluate_bots.py` bietet dasselbe als Kommandozeile, auch als
Jeder-gegen-jeden-Turnier. Hinweis: Das Notebook importiert `tests.test_bot_performance`, die Datei liegt
inzwischen unter `tests/core/`; der Import muss für Phase 0 angepasst werden. Außerdem begrenzt die
Python-Version die Suche über Zeit (im Notebook 10 ms je Zug), die Ergebnisse hängen also vom Rechner ab.

**Umsetzung in Augur:**

1. **Simulator** `tools/bot-eval.mjs` (Node, ohne DOM, nutzt dieselben Module wie das Spiel): spielt N
   Partien mit festen Seeds, rotiert die Sitzpositionen, schreibt pro Partie, Runde und Spieler eine Zeile
   in eine CSV-Datei (Seed, Stufe, Stil, Position, Ansage, Stiche, Punkte, Platz). Weil die Suche über
   Rollout-Zahlen statt Zeit begrenzt ist, sind die Läufe auf jedem Rechner identisch reproduzierbar.
2. **Auswertung** in einem Jupyter-Notebook `augur/design/bot-eval.ipynb` (Python, pandas, scipy), nach
   dem Vorbild von `bot_eval.ipynb`. Läuft auf dem Laptop; Ergebnisse (Tabellen, Diagramme) werden im
   Notebook mit eingecheckt. Der Simulator selbst bleibt ohne Python-Abhängigkeit.
**Umfang für Release 1 (2026-12-20):** validiert werden die drei Stufen (H1–H3, dazu H7 und für die
   Verfahrenswahl H8). H4–H6 zu den Stilen sind zurückgestellt.
3. **Zu belegende Hypothesen** (Signifikanzniveau 1 %, Mindestumfang je Vergleich 500 Partien à
   15 Runden; der genaue Umfang wird nach einem Probelauf über die Streuung festgelegt):

   | Nr. | Hypothese | Test |
   |---|---|---|
   | H1 | Experte > Fortgeschritten > Anfänger in Durchschnittspunkten | Welch-t-Test bzw. Mann-Whitney-U, je Paar |
   | H2 | dieselbe Reihenfolge in Siegquote und Trefferquote der Ansagen | Chi-Quadrat |
   | H3 | Auf Stufe Anfänger verliert ein Bot gegen Fortgeschrittene deutlich (Siegquote unter 15 %) | Konfidenzintervall der Siegquote |
   | H4 | Innerhalb einer Stufe: Stil „vorsichtig“ sagt im Mittel weniger an als „angriffslustig“, „ausgewogen“ liegt dazwischen | t-Test auf Ansagen je Runde |
   | H5 | Innerhalb einer Stufe: „vorsichtig“ hat geringere Punktestreuung als „angriffslustig“ | Levene-Test |
   | H6 | Innerhalb einer Stufe sind die Stile gleich stark: Unterschied der Durchschnittspunkte kleiner als eine vorab festgelegte Schwelle (Vorschlag: 5 % des Mittelwerts) | Äquivalenztest (TOST) |
   | H7 | Die Stufe Experte ist mindestens so stark wie das stärkste Profil der Python-Version (Vergleichswerte aus Phase 0) | Vergleich der Kennzahlen |
   | H8 | Verfahrensvergleich (4.6): Varianten A–D bei gleichem Rechenbudget im Turnier gegeneinander; je Stufe wird die Variante gewählt, die signifikant mehr Punkte holt, bei Gleichstand die schnellere | Welch-t-Test bzw. Mann-Whitney-U, Chi-Quadrat |

4. **Im Test-Gate:** Die langen Läufe sind nicht Teil von `npm test`. Ein kurzer, geseedeter Unit-Test
   (etwa 50 Partien à 3 Runden) prüft nur, dass der Simulator läuft und die grobe Reihenfolge Experte vor
   Anfänger hält; mit festem Seed ist er deterministisch und damit nicht wackelig.
5. **Wann laufen die langen Tests:** am Ende der Bot-Phase und nach jeder Änderung an `bots/profiles.js`.
   Werden Hypothesen verfehlt, werden die Parameter der Stufen angepasst und der Lauf wiederholt. Die
   Ergebnisse werden in `implementation.md` vermerkt.

### 4.6 Wahl des Suchverfahrens

**Ausgangslage.** Für Stichspiele gilt PIMC (Stichprobenwelten ziehen, jede wie ein Spiel mit offenen
Karten bewerten, Ergebnisse mitteln) als etabliertes Verfahren; es wurde für Bridge, Skat, Spades und
Hearts eingesetzt (Long et al. 2010, Cazenave/Ventos 2021). Bekannte Schwächen sind „Strategy Fusion“
(jede Welt wird getrennt optimiert) und „Non-Locality“ (das Wissen der Gegner wird nicht berücksichtigt);
gegen Strategy Fusion wurde IS-MCTS entwickelt (Cowling et al. 2012). Den größten praktischen Gewinn
brachte bei Skat eine bessere Inferenz, also das Ziehen wahrscheinlicher Welten aus dem Spielverlauf
(Solinas et al. 2019, Rebstock et al. 2019). Für Wizard selbst erreichte ein Deep-Q-Learning-Ansatz per
Self-Play 66–87 % getroffene Ansagen und schlug eine Heuristik; eine Baumsuche über gesampelte Zustände
brachte dort keine Verbesserung. Gegen Menschen oder MCTS wurde nicht getestet (Schumacher/Pleines 2022).

**Entscheidung (2026-12-20):** kein Wechsel zu neuronalen Netzen oder Reinforcement Learning in
Release 1 (Trainingsumgebung, Modelldateien, Stufen schwer gezielt einstellbar). Stattdessen eine
austauschbare Bot-Schnittstelle mit vier Varianten, die die statistische Validierung (4.5) vergleicht:

| Variante | Inhalt | Erwarteter Nutzen (Einschätzung) |
|---|---|---|
| A | Port des bisherigen Verfahrens: Determinisierung, UCB über die eigenen Karten, heuristische Rollouts | Basis und Vergleichsmaßstab |
| B | A + Inferenz (Fehlfarben, Gewichtung der Welten nach den Ansagen) + Ansage per Simulation | groß – die Punkte hängen fast nur am Treffen der Ansage |
| C | B + exakte Endspielsuche: ab `play.endgameCards` Karten je Hand jede Welt exakt durchrechnen (Mehrspieler-Suche, jeder Spieler maximiert seine Rundenpunkte) | mittel, vor allem in den letzten Stichen |
| D | IS-MCTS (Single-Observer) mit denselben Inferenz- und Ansage-Bausteinen wie B | unsicher; wird gebaut und gemessen, nicht vorausgesetzt |

Welche Variante eine Stufe nutzt, ist ein Parameter (`play.algorithm`). Die Varianten B–D bauen auf
denselben Modulen auf (Determinisierung, Inferenz, Rollout-Politik, Bewertung), damit der Mehraufwand je
Variante klein bleibt. Neuronale Verfahren bleiben eine Option für später; ein kleines Netz ließe sich im
Browser ohne weiteres ausführen.

## 5. Bedienoberfläche

### 5.1 Elemente des Spieltischs (übernommen)

Nach den Screenshots der bisherigen Apps (`reference/`, sowie
[docs/golden_arcade](https://github.com/PeterWazinski/Wizard/tree/main/docs/golden_arcade)):

- Titelzeile mit Symbolen rechts: Stichübersicht (Verlauf), Regeln, Einstellungen. Die Sprache wird nur in
  den Einstellungen gewählt. Als installierte App auf dem iPad beginnt die Zeile 25 px unter der
  Statusleiste, weil iPadOS den Streifen darunter weichzeichnet.
- Stirnrunde: Die Fenster für Ansage und Trumpf sind schmal und sitzen unten, damit die offenen Karten
  der Bots frei bleiben.
- Links oben: Rundenzähler („Runde 3/10“), Statuszeile („Du bist dran“), darunter Trumpfkarte und
  angespielte Farbe.
- Mitte: Spieltisch mit dem Stich in der Mitte, die drei Bots links, oben und rechts, der Mensch unten
  mit seiner Hand.
- Je Spieler eine Stichanzeige (F16), Prinzip der bisherigen App: schwarz umrandetes Kästchen = gehört zur
  Ansage, rot = über der Ansage; Haken für gewonnene Stiche, Kreuz für zu viele. Dazu gewonnen/angesagt
  als Zahl.
  - **Querformat:** Kästchen. Jedes Kästchen ist in den Runden 1–10 **gleich groß** (die Reihe wird mit der
    Runde länger). Nur in den Runden 11–15 werden die Kästchen schmaler, so dass die Reihe nicht breiter als
    bei Runde 10 wird. Keine Info-Blase.
  - **Hochformat** (umgesetzt in Phase 13): keine Kästchen, stattdessen die dunkle Info-Blase („noch 2“, „genau“,
    „1 zu viel“).
- Rechts oben: Punktetabelle je Runde; die laufende Runde hervorgehoben.
- Dialoge: Ansage, Trumpfwahl (neu), Rundenende (im oberen Bereich, damit der letzte Stich sichtbar
  bleibt), Spielende, Einstellungen, Regeln (Hilfe-Popup, 5.6), Stichübersicht, „Spiel läuft – fortsetzen oder neu?“.

### 5.2 Layout

- **Grundaufteilung (F17), auch bei Änderungen im Detail beizubehalten:** Spieler und Tisch in der Mitte,
  die eigene Hand unten, Rundeninformationen links, Punkte und Statistik rechts.
  Besprechungsgrundlage: [mockups/table-layout.html](mockups/table-layout.html).
- **iPad Querformat** (Bezugsgröße 1180 × 820 und 1194 × 834 CSS-Pixel, Safari und Homescreen-App mit
  Sicherheitsabständen) und **Full HD im Browser** (ca. 1920 × 950 sichtbare Fläche) sind Pflicht.
- Das Layout skaliert flüssig zwischen diesen Größen (CSS Grid, Größen in Abhängigkeit von der Höhe), nicht
  als fest skalierte Leinwand wie bisher (1200 × 800).
- Sortierung der Hand von links nach rechts: Zauberer, dann die Farben Kreuz, Pik, Herz, Karo (je absteigend),
  zuletzt die Narren.
- Die Hand des Menschen passt bis 15 Karten (letzte Runde) in eine Reihe; die Karten überlappen bei
  Bedarf.
- Hochformat auf dem iPad (ab 700 px Breite): spielbar (Phase 13, F18). Eine Spalte: Rundeninfo und Punkte oben
  nebeneinander (Punkte nur laufende Runde und Summe), darunter der Tisch mit Info-Blase statt Kästchen, unten die
  Hand. Auf dem iPhone im Hochformat erscheint weiter der Hinweis „Gerät drehen“ (Release 2, optional).
- **Überarbeitung Hochformat iPad (freigegeben 2026-12-23, F24;** Entwurf „iPad hoch – Vorschlag“ auf der
  Design-Fläche <https://claude.ai/artifact/Dhq4nSw7P4EF4igt3Whs5e>, privat): Anlass war, dass der Tisch sehr
  groß und die Karten sehr klein wirkten.
  - Eine **Info-Zeile** statt zwei Kästen: Runde und Status, Trumpf (kleine Karte), Bedienfarbe, Ansagen
    gesamt, Punkte als eine Zeile „Du 120 · B1 80 · …“; Tippen darauf öffnet die volle Tabelle.
  - **Tisch rund 15 % niedriger** (ca. 500 statt 590 px bei 1180 px Bildschirmhöhe), Stichkarten etwas kleiner.
  - **Hand in zwei Reihen** ab 6 Karten; die zweite Reihe überlappt die erste leicht. Die Karten werden mit
    der Kartenzahl kleiner, bleiben aber deutlich größer als bisher (eine Reihe, ca. 60 px bei 15 Karten).
    Richtwerte bei 820 px Breite, Reihen à ⌈n/2⌉ Karten, 16 px Überlappung:

    | Karten | je Reihe | Kartenbreite |
    |---|---|---|
    | bis 10 | bis 5 | 150 px (Obergrenze) |
    | 11–12 | 6 | ca. 140 px |
    | 13–14 | 7 | ca. 124 px |
    | 15 | 8 | ca. 108 px |

    Die Breite wird im Code aus der verfügbaren Breite berechnet, nicht fest hinterlegt.
  - Umgesetzt (Version 4): Die Punktezeile heißt „Spielstand ▾“, Spieler als „Du, B1, B2, B3“; Tippen öffnet die
    volle Tabelle als Fenster. Das Punkte-Panel rechts entfällt im Hochformat. Tisch 42 % der Bildhöhe.
  - Spielbare Karten hell und leicht angehoben, nicht spielbare abgedunkelt (deckend, nicht durchscheinend).
  - Bei der Ansage zeigt der Dialog weiterhin die eigene Position; eine zusätzliche Reihenfolge-Anzeige an
    den Plätzen ist nicht nötig (F21 erledigt).
- **iPhone im Hochformat (Entwurf 2026-12-23, Frage F22;** „iPhone hoch – Vorschlag“ auf derselben Fläche):
  tauglich, wenn die Fläche konsequent geteilt wird: Titelzeile mit Runde, Info-Zeile, Tisch mit den Gegnern als
  kompakte Namensschilder und dem Stich als Kreuz, Hand in zwei Reihen à 5 (Karten ca. 80 × 116 px). Bis
  10 Karten passt das ohne Scrollen auf 390 × 844 px; ab 11 Karten **drei Reihen** (Entscheidung F22), Tisch
  entsprechend niedriger. Punkte, Stichübersicht und Dialoge als Blatt von unten. Release 2.
- **iPhone im Querformat (eingeplant 2026-12-23, F27):** Bisher erscheint dort kein Hinweis, sondern das
  iPad-Layout verkleinert: Grundschrift 7–8 px, Handkarten 34–39 px breit, Ansageknöpfe ca. 20 px (gemessen bei
  844 × 390 und 750 × 340 CSS-Pixeln). Das ist bedienbar, aber zu klein. Ziel: ein eigenes kompaktes Layout für
  niedrige Bildschirme im Querformat (Höhe unter 500 px).
  - Bezugsgrößen: 844 × 390 (Homescreen-App, iPhone 13–16) und ca. 750 × 340 (Safari mit Leisten), jeweils mit
    Sicherheitsabständen für Notch bzw. Dynamic Island (`env(safe-area-inset-*)`); kleinste Größe 667 × 375
    (iPhone SE) muss spielbar bleiben.
  - Keine Seitenspalten: eine **Info-Zeile** oben (ca. 28 px) mit Runde, Trumpf (kleine Karte), Bedienfarbe,
    Ansagen gesamt, „Spielstand“ als eine Zeile (Tippen öffnet die Tabelle als Blatt) und den Knöpfen.
  - **Tisch** ca. 170–200 px hoch: die drei Gegner als kompakte Namensschilder (links, oben, rechts) mit
    Ansage/Stichen, der Stich als Kreuz in der Mitte.
  - **Hand in einer Reihe**, Karten ca. 56 × 78 px; ab etwa 12 Karten überlappen sie (bei 15 Karten Schritt ca.
    48 px). Spielbare Karten leicht angehoben.
  - Grundschrift mindestens 12 px, Tippflächen mindestens 44 × 44 pt; Dialoge kompakt, höchstens 90 % der Höhe,
    bei Bedarf scrollbar.
  - Statt eines Entwurfs auf der Design-Fläche wurde direkt umgesetzt und mit Screenshots abgestimmt
    (2026-12-23). Grundschrift 12–14 px; Beschriftungen, Statuszeile, Geber-Marke und Info-Blasen mindestens 10 px.
    Bei schmalen Geräten (bis 720 px Breite) stehen die Beschriftungen zweizeilig. Das Rundenergebnis liegt über
    dem ganzen Tisch, der letzte Stich ist dahinter ausgeblendet.
- Redesign: gleiche Anordnung wie bisher, aber aufgeräumter (Spieltisch als Fläche statt einzelner Kästen,
  klarere Hervorhebung des Spielers am Zug, Animation des Kartenwegs in den Stich und zum Gewinner).

### 5.3 Farbthemen

Zwei Themen aus der bisherigen App (`arcade_ui/color_constants.py`), umgesetzt als CSS-Variablen. Das dritte
Thema „Grün“ wird nicht übernommen, es ist zu hell (F15):

| Thema | Hintergrund | Tisch/Hand | Dialog | Hervorhebung | Text |
|---|---|---|---|---|---|
| Navy (Standard) | `#0A2846` | `#2B5275` | `#0C2F52` | `#EAC55F` | `#F0EAD6` |
| Dunkelgrün | `#1F5D48` | `#253F37` | `#183F34` | `#EAC55F` | `#F0EAD6` |

Akzentfarben der Web-App: Bestätigen `#1BA674`, Schließen/Weiter `#2D7DFF`. Kontraste werden im Redesign
nach WCAG AA geprüft (axe-core wie bei Sudoku).

### 5.4 Kartengestaltung

- **Farbkarten von RevK (Entscheidung 2026-12-20, ersetzt F7/F1a für die 52 Farbkarten):** Zahlen- und
  Bildkarten stammen aus den SVG-Karten von Adrian Kennard („RevK“), <https://www.me.uk/cards/>, Lizenz
  CC0. Die Bildkarten sind laut Autor von einem gemeinfreien Piquet-Blatt von Goodall & Son (um 1870)
  nachgezeichnet. Verwendet wird die Variante mit **einfachem Pik-Ass**. Angepasst werden: Umfärbung auf das
  zweifarbige Blatt, Eckzeichen B/D/K/A im deutschen bzw. J/Q/K/A im englischen Spiel (Buchstaben als
  eigene Pfade), Kartenmaße und Rahmen passend zum Layout. Nennung freiwillig, aber gewünscht vom Autor:
  unter „Credits“ (9.2).
- Vor der Übernahme prüfen: Lizenzangabe auf der Download-Seite und in den Dateien (der Eintrag beruht auf
  dem Blogbeitrag des Autors von 2018).
- Schrift für eigene Beschriftungen: Systemschrift oder eine Schrift unter SIL Open Font License.
- **Zauberer und Narren:** Laut Materialliste der Referenzausgabe gibt es die Narren je einmal in Gelb,
  Rot, Grün und Blau; für die Zauberer ist das wahrscheinlich ebenso, aus dem PDF-Text aber nicht
  eindeutig zu lesen. Augur übernimmt die Idee: Jede der vier Zauberer- und Narrenkarten trägt die Farbe bzw. das
  Symbol einer der vier Farben, rein als Gestaltung. Zusätzlich zu den Bildkarten bekommen auch
  Zauberer und Narren ein Bild (Entscheidung F1a), ohne Anlehnung an die AMIGO-Illustrationen:
  - **Hut-Symbole (Entscheidung 2026-12-20, F19):** Zauberer zeigen einen Zaubererhut, Narren eine
    Narrenkappe als zentrales Motiv, dazu das Farbsymbol der jeweiligen Karte. Beide sind **eigene
    Zeichnungen** im Stil der Bildkarten (schwarze Kontur, goldene Verzierung, Kartenfarbe). Die
    ebenfalls vorgelegten Symbole von game-icons.net wurden auf dem Kartenbogen verworfen.
  - Buchstabe in den Ecken und gut sichtbar im Bild: **Z / N** im deutschen, **W / J** im englischen
    Spiel. Alles als SVG.
- Kartenrückseite: eigenes Motiv (für den verdeckten Stapel und die Stirnrunde), im Stil passend zu den
  RevK-Karten.
- **Alle Figuren- und Sonderkarten haben ein Bild** (Vorgabe des Nutzers, 2026-12-20): Bube, Dame, König
  (RevK) sowie Zauberer und Narren (Hut-Symbole). Keine Karte besteht nur aus Text.
- **Blatt (Entscheidung F1, geändert durch F20):** französisches Blatt in zwei Farben – Pik und Kreuz
  schwarz, Herz und Karo rot. Werte 2–10, Bube, Dame, König, Ass; Ass ist die höchste Karte. Bildkarten
  von RevK (siehe oben); ihre Gewänder behalten die klassischen Farben Rot, Blau und Gold, das Blau jedoch dunkler
  (`#17377A` statt `#4444FF`, das lila wirkte; Wahl des Nutzers aus zwei Proben). Zauberer und
  Narren tragen je eines der vier Farbsymbole.

### 5.5 Sprache

Alle Texte in Englisch und Deutsch in einem Modul (`i18n.js`, wie Sudoku); Startsprache = Gerätesprache,
umschaltbar. Basis ist der Katalog aus `web_app/i18n.py`. Der Regeltext im Hilfe-Popup wird in eigenen
Worten geschrieben, nicht aus der AMIGO-Anleitung übernommen (5.6).

### 5.6 Hilfe-Popup mit den Spielregeln

- **Inhalt:** die Spielregeln aus [spielregeln.md](spielregeln.md) (Abschnitte „Worum es geht“ bis
  „Tipps“): Karten, Ablauf einer Runde, Bedienen, Stichgewinn, Wertung, Spielende und die **einstellbaren
  Varianten** „Zauberer als erste Karte“ und „Geberregel“ sowie die Rundenzahl. Die Datei ist die
  verbindliche Textvorlage; die englische Fassung wird daraus übersetzt.
- **Bezug zum laufenden Spiel:** Oben im Popup ein Kasten „In diesem Spiel gilt“ mit den aktuell aktiven
  Einstellungen (Rundenzahl, Zauberer zuerst, Geberregel; später Stirnrunde). Im Abschnitt „Einstellbare
  Varianten“ ist die aktive Wahl jeweils markiert. Hinweis, dass Änderungen ab dem nächsten Spiel gelten.
- **Öffnen:** über das Fragezeichen-Symbol in der Titelzeile, über die Taste H am Desktop und über ein
  Info-Symbol neben den beiden Varianten im Einstellungsdialog, das direkt zum passenden Abschnitt springt.
- **Bedienung:** modales Fenster, scrollbar, auf dem iPad quer und in Full HD ohne Zoomen lesbar;
  Inhaltsverzeichnis mit Sprungmarken; Schließen per Schaltfläche, Tippen außerhalb und Escape. Ein
  laufender Bot-Zug wird währenddessen angehalten und danach fortgesetzt.
- **Darstellung der Karten:** Farbsymbole in den Kartenfarben des Themas, Z/N bzw. W/J je nach Sprache.
- **Umsetzung:** Text in `js/rules-text.js` als strukturierte Daten (Abschnitte, Absätze, Listen) für
  de und en, keine Markdown-Verarbeitung zur Laufzeit; aktive Einstellungen werden eingesetzt. Ändert sich
  eine Regel oder Einstellung, werden `spielregeln.md`, `rules-text.js` und diese PRD gemeinsam
  angepasst.

### 5.7 Künstlerische Gestaltung (Entscheidung 2026-12-23: Entwurf B „Der Bussard“)

Anlass: Das Layout wirkt nüchtern. Zwei Entwürfe für das iPad quer liegen auf der Design-Fläche
<https://claude.ai/artifact/Dhq4nSw7P4EF4igt3Whs5e> (privat):

| | Entwurf A „Das Auge“ | Entwurf B „Der Bussard“ |
|---|---|---|
| Idee | Das Auge der Kartenrückseite als Leitmotiv | Ein Augur deutet den Vogelflug: Bussardkopf mit strengem Blick als Wappentier |
| Farben | Nachtblau, Gold (wie die Rückseite) | Dunkelgrün, Kupfer/Ocker, Bein-Weiß |
| Schrift | Titel und Namen in einer Antiqua-Versalschrift (Cinzel), Text Inter | Titel und Namen in Kapitälchen (Cormorant SC), Text Inter |
| Titel | Auge mit Strahlenkranz links von „AUGUR“, goldene Linien | Bussardkopf links von „Augur“, kleine Vogelzüge als Ornament |
| Tisch | ovaler Tisch mit doppeltem Goldrand und Schatten, großes Auge als Wasserzeichen unter dem Stich | rechteckiger Tisch mit Kupferrand, Bussard-Silhouette als Wasserzeichen |
| Wer ist dran | kleines Auge am Namensschild; Idee: die Pupille des Wasserzeichens blickt zum Spieler am Zug | kleiner Bussardkopf am Namensschild, blickt zum Spieler am Zug |
| Stiche | Rauten (◆ gewonnen, ◇ offen), grün bei getroffener Ansage | Federn (gefüllt = gewonnen), grün bei getroffener Ansage |
| Punkte | Tafel „Weissagungen“ | Tafel „Vogelschau“ |
| Statuszeile | „Das Auge ruht auf dir“ | „Der Bussard wartet auf deinen Zug“ |

Gemeinsam: Karten bleiben unverändert (RevK, Hut-Symbole), Bedienung und Anordnung wie bisher; Schmuck nur
dort, wo er keine Information verdeckt; Webfonts werden für den Offline-Betrieb mit ausgeliefert (Lizenz OFL)
oder durch eine Systemschrift ersetzt.

**Entscheidung F23 (2026-12-23):** Entwurf B „Der Bussard“ auf Dunkelgrün wird für **alle Layouts**
übernommen: iPad quer, iPad hoch (10 und 15 Karten) und iPhone; die Entwürfe auf der Design-Fläche zeigen
alle vier Ansichten im Bussard-Stil. Umsetzung:

- Farben: Grund `#0F261D`, Flächen `#173A2D`, Tisch `#1C4535`, Kupfer `#C98A3D` (Linien, Rahmen,
  Feder-Umrisse), Bernstein `#E8B44A` (Status, Hervorhebung), Bein-Weiß `#EFE6D2` (Text), Grau-Grün
  `#B9C9BD` (Beschriftungen), Grün `#7FD49A` (Ansage getroffen).
- Schrift: Titel, Rundenanzeige und Namen in Kapitälchen (Cormorant SC, SIL OFL, mit ausgeliefert für den
  Offline-Betrieb), sonst Inter oder Systemschrift.
- Bussardkopf: Wappen in der Titelzeile, Wasserzeichen unter dem Stich, kleiner Kopf am Namensschild des
  Spielers am Zug. Die Entwurfszeichnung ist grob; vor der Umsetzung sauber zeichnen oder ein Icon mit
  freier Lizenz (CC0/CC BY) wählen und in `LICENSES.md` nennen.
- Stiche als Federn (gefüllt = gewonnen, grün bei getroffener Ansage). Punktetafel heißt **„Spielstand“**
  (englisch „Score“), Statuszeile schlicht **„Du bist dran“** (englisch „Your turn“); keine verspielten Texte
  (Entscheidung F26). Der Bussard zeigt sich als Wappen, Wasserzeichen und Kopf am Namensschild.
- **Zwei Farbthemen mit Bussard-Verzierungen (Entscheidung F25):** Die Verzierungen (Wappen, Wasserzeichen,
  Federn, Kapitälchen, Rahmenlinien) gibt es in beiden Themen; die Einstellung „Farbthema“ bleibt.

  | Rolle | Dunkelgrün | Navy |
  |---|---|---|
  | Grund | `#0F261D` | `#0A2846` |
  | Flächen | `#173A2D` | `#12305A` |
  | Tisch | `#1C4535` | `#1D4470` |
  | Linien, Rahmen, Bussard | Kupfer `#C98A3D` | Gold `#D9B45A` (wie die Kartenrückseite) |
  | Status, Hervorhebung | `#E8B44A` | `#EAC55F` |
  | Text / Beschriftungen | `#EFE6D2` / `#B9C9BD` | `#F0EAD6` / `#B9C4D3` |
  | Ansage getroffen | `#7FD49A` | `#5FD08F` |

- Umgesetzt (Version 4, 2026-12-23): Bussardkopf und Federn sind eigene Zeichnungen (`assets/bussard/`), als
  Maske in der Linienfarbe des Themas. Federn über der Ansage rot. Die Überschrift „Spielstand“ im Punkte-Panel
  steht in der Hervorhebungsfarbe, weil Kupfer auf Dunkelgrün für kleine Schrift zu wenig Kontrast hat.
  Ein drittes Thema „Grün“ gibt es nicht (der Code kennt nur Navy und Dunkelgrün); die Tabelle in 5.3 ist
  damit überholt.

## 6. Persistenz

- Einstellungen und das laufende Spiel werden nach jedem Zug in `localStorage` gespeichert (Schlüssel mit
  Präfix `augur.`). Beim Öffnen: „Spiel läuft – fortsetzen oder neu?“.
- Gespeichert wird der vollständige Spielzustand einschließlich Seed, damit ein fortgesetztes Spiel gleich
  weiterläuft.
- Lokale Statistik (Spiele, Siege, Trefferquote der Ansagen) kommt in Release 2 (Entscheidung F9). Release 1
  legt dafür nur fest, dass Spielergebnisse später auswertbar gespeichert werden können.

## 7. Technische Anforderungen

- **Sprache:** ES-Module, JSDoc-Typen, Prüfung mit `tsc --noEmit` und `checkJs` + `strict` über eine
  `jsconfig.json`; Domänentypen in `js/types.d.ts`, eingebunden per `@import`. Kein Build-Schritt, kein
  Framework (Repo-Regel).
- **Struktur** (an Sudoku angelehnt):
  - reine Logik ohne DOM: `cards.js`, `rules.js`, `scoring.js`, `state.js` (Zustandsmaschine des Ablaufs),
    `rng.js`, `bots/heuristics.js`, `bots/montecarlo.js`, `bots/profiles.js`, `config.js`, `i18n.js`;
  - DOM: `view.js`, `controller.js`, `dialogs.js`, `settings.js`, `storage.js`, `main.js`;
  - Worker: `bots/bot.worker.js` + `bots/bot-client.js`;
  - Werkzeuge: `tools/bot-eval.mjs` (Simulator, 4.5), Auswertung in `design/bot-eval.ipynb`;
  - `css/base.css` (Layout), `css/themes.css` (zwei Themen), `cards/` (SVG), `sw.js`,
    `manifest.webmanifest`, `icons/`.
- **PWA:** Manifest mit `display: standalone`, Icons 192/512 und maskable, `apple-touch-icon`; Service
  Worker mit Precache aller Dateien und `VERSION`-Konstante wie Sudoku.
- **Zufall:** ein seedbarer Generator für Mischen und Bots; `?seed=` in der URL für Tests.
- **Tests:** Unit-Tests mit `node --test` (Regeln, Wertung, Bots, Zustandsmaschine; Regeltests nach dem
  Vorbild von `tests/core` der Python-App); E2E mit Playwright auf den vier Repo-Projekten, zusätzlich ein
  Desktop-Projekt mit 1920 × 1080. Die langen Bot-Simulationen (4.5) laufen außerhalb des Test-Gates.
- **Hosting:** GitHub Pages unter `https://peterwazinski.github.io/niceties/augur/`.
- **Leistung:** Ein Bot-Zug der stärksten Stufe dauert auf einem iPad (A14 oder neuer) höchstens etwa
  1 Sekunde; die Oberfläche reagiert während der Berechnung.

## 8. Übernahme und Verzicht

| Aus der Python-App | Augur |
|---|---|
| `engine/` (Karten, Regeln, Wertung) | portiert, mit Korrekturen aus 3 und 4.4 |
| `bots/` | portiert und erweitert (4) |
| Ablaufsteuerung (`sync_controller`, `phase_orchestrator`, `round_manager`, `trick_manager`) | als Zustandsmaschine in `state.js`/`controller.js` neu |
| i18n-Katalog | übernommen und ergänzt |
| Farbthemen | Navy und Dunkelgrün übernommen (5.3) |
| WebSocket-, Session-, Logging-Schicht, NiceGUI, Arcade, PyInstaller, Render-Deployment | entfällt |
| Kartengrafiken | ersetzt oder geprüft (9.2) |

## 9. Rechtliches (keine Rechtsberatung)

### 9.1 Name

**Entscheidung F6: Das Spiel heißt „Augur“** (lateinisch für Vogelschauer, Vorhersager; funktioniert
im Deutschen und Englischen). Vor einer breiteren Veröffentlichung den Namen in DPMAregister und
EUIPO/TMview prüfen.

Geprüfte Alternativen:

- **„Lizard“ ist nicht zu empfehlen.** Es gibt bereits ein Online-Kartenspiel mit diesem Namen, das genau
  dieses Spielprinzip hat (Stiche vorhersagen, bis 6 Spieler, Sonderkarten), vorgestellt im Januar 2021
  auf [Product Hunt](https://www.producthunt.com/products/lizard). Ob es noch betrieben wird oder eine Marke
  eingetragen ist, wurde nicht geprüft.
- **„Blizzard“ ist nicht zu empfehlen**, weil Blizzard Entertainment eine sehr bekannte Spielemarke ist (Allgemeinwissen,
  für diesen Entwurf nicht recherchiert).
- Empfehlung: einen eigenen Namen wählen, der weder an „Wizard“ anklingt noch im Spielebereich belegt ist,
  und ihn vor der Veröffentlichung in DPMAregister, EUIPO/TMview und mit einer Websuche prüfen. Für ein
  nicht kommerzielles Hobbyprojekt auf GitHub Pages ist das Risiko geringer, aber nicht null.

**Namensvorschläge (Stand Entwurf 3).** Für die ersten vier hat eine kurze Websuche am 2026-12-19 kein
Kartenspiel dieses Namens gezeigt. Das ist keine Markenrecherche; Register wurden nicht abgefragt.

| Name | Idee | Hinweis |
|---|---|---|
| **Stichhaltig** | „stichhaltig“ = belastbar; man muss seine Stiche genau „halten“ | deutsch; im Englischen erklärungsbedürftig |
| **Punktlandung** | genau die angesagte Zahl treffen | deutsch, sehr anschaulich |
| **Stichfest** | Wortspiel mit „hieb- und stichfest“ | deutsch; kurz |
| **Augur** | lateinisch für Vogelschauer/Vorhersager; funktioniert in DE und EN | neutral, kurz, wenig verspielt |
| **Spot On** | englisch „genau richtig“ | englisch; als Begriff weit verbreitet, daher schwach unterscheidbar |

Zu vermeiden sind außerdem Namen nahe „Sticheln“ (eingeführtes Kartenspiel) und nahe „Oh Hell“ (der
traditionelle Name dieser Spielfamilie). Die Belege dazu stammen aus der Websuche, nicht aus Registern.

### 9.2 Kartengrafiken

- Die PNG-Karten der Python-App stammen nach Dateinamen und Aussehen sehr wahrscheinlich aus dem Satz
  **„Vector Playing Cards“ von Byron Knoll**. Auf
  [OpenGameArt](https://opengameart.org/content/playing-cards-vector-png) ist er als CC0 eingestellt;
  Knoll hat ihn laut seinem Blog gemeinfrei gemacht (zitiert z. B. im R-Paket RVideoPoker).
- Vorbehalte aus der Diskussion auf OpenGameArt: Die Bildkarten seien nach Bicycle-Karten des späten
  19. Jahrhunderts gezeichnet (vermutlich gemeinfrei). Das verzierte Pik-Ass stamme von einer anderen
  Urheberin, ohne Nachweis der Gemeinfreiheit. Das `ace_of_spades.png` der Python-App zeigt genau so ein
  verziertes Pik.
- Entscheidung: Die PNGs der Python-App werden nicht übernommen. Die 52 Farbkarten kommen von **RevK**
  (CC0, Bildkarten nach einem gemeinfreien Blatt um 1870 nachgezeichnet, einfaches Pik-Ass); Zauberer,
  Narren und Rückseite gestaltet Augur selbst (5.4).
- Geprüfte Alternativen (Stand 2026-12-20): Byron Knoll (CC0, aber Pik-Ass unklarer Herkunft), David
  Bellot „SVG-cards“ (LGPL 2.1, Pariser Bild), Heratexx „Classic 4-Color Poker Deck“ (CC0, vierfarbig,
  nach Seitenbeschreibung vermutlich ohne Figuren), Kenney „Playing Cards Pack“ (CC0, Pixel-Stil).
- **Fremde Icons:** werden nicht verwendet (F19). Falls später doch: nur unter einer Lizenz, die
  Bearbeitung und Weitergabe erlaubt, mit Nennung unter „Credits“, in `augur/assets/LICENSES.md` und im
  `augur/README.md`.
- Flaticon wurde geprüft und verworfen: Die kostenlose Lizenz verlangt Namensnennung, erlaubt Bearbeitung,
  untersagt aber die Weitergabe der Inhalte (Nutzungsbedingungen Abschnitt 8.3, gelesen am 2026-12-20);
  das verträgt sich schlecht mit einem öffentlichen Repo. Laut Preisseite gibt es SVG zudem nur mit
  Premium.

### 9.3 Regeltext und Gestaltung

Spielregeln als solche sind nicht urheberrechtlich geschützt, der Text der Anleitung und die Illustrationen
aber schon. Augur formuliert die Regeln selbst, nutzt keine AMIGO-Grafiken und keine Begriffe wie
„Block des Schicksals“.

## 10. Releases

**Release 1:** alles aus diesem Dokument außer den Punkten unten. Die Stirnrunde (3.6) und das spielbare
Hochformat auf dem iPad (5.2) bilden die letzte Entwicklungsphase von Release 1.

**Release 2:**

- Lokale Statistik (Entscheidung F9).
- Optional, ohne Priorität: iPhone-Hochformat (Entwurf in 5.2); tiefere Suche für die Stufe Experte.
  Das iPhone im Querformat ist nicht hier, sondern in Version 4 eingeplant (F27).
- Künstlerische Gestaltung (5.7), sobald ein Entwurf gewählt ist (F23); Umfang offen, auch vor Release 2
  möglich.

## 11. Akzeptanzkriterien (Zusammenfassung)

- Ein volles Spiel mit jeder Rundenzahl (3, 10, 15) läuft offline von Anfang bis Ende, auf iPad (Homescreen-App)
  und Desktop.
- Alle Regeln aus 3 sind als Unit-Tests abgedeckt, jede Einstellung aus 3.8 mit mindestens einem Test in
  beiden Stellungen.
- Ein aufgedeckter Zauberer mit dem Menschen als Geber öffnet die Trumpfwahl.
- Das Hilfe-Popup enthält alle Regeln aus `spielregeln.md` in beiden Sprachen und zeigt die aktiven
  Einstellungen an.
- Die statistische Validierung (4.5) belegt H1–H6; H7 und H8 sind dokumentiert, die Wahl der Variante je Stufe ist begründet.
- Sprache, Thema und laufendes Spiel bleiben nach Neustart der App erhalten.
- Keine Netzwerkanfrage nach dem ersten Laden; keine Grafiken unklarer Herkunft im Repo.

## 12. Offene Fragen

Keine. F1–F27 sind entschieden (13); F21 war kein Fehler.

## 13. Entscheidungen

| Datum | Frage | Entscheidung |
|---|---|---|
| 2026-12-19 | F7 Kartengrafiken | (für Farbkarten ersetzt am 2026-12-20, siehe „Kartenquelle“) Alle 60 Karten als eigene SVG-Grafiken, per JavaScript aus Daten erzeugt; nichts abgezeichnet; Bildkarten schlicht gestaltet; Zauberer/Narren ohne Anlehnung an die AMIGO-Illustrationen |
| 2026-12-19 | F11 Spielerzahl | Fest 4 Spieler: ein Mensch, drei Bots |
| 2026-12-19 | F12 Letzte Runde | Die letzte Runde des Spiels ist immer ohne Trumpf, auch bei 3 oder 10 Runden, damit sich das Spielende samt trumpfloser Runde in kurzen Spielen testen lässt |
| 2026-12-19 | F2 Rundenzahl | Einstellbar 3 / 10 / 15 wie bisher; 3 Runden erlauben schnelle manuelle Tests des Spielendes; Standard 10 (Entscheidung 2026-12-19) |
| 2026-12-19 | F1 Blatt | Vierfarbiges französisches Blatt mit Ass und Bildkarten, wie im Entwurf (Lesart siehe F1a) |
| 2026-12-19 | F3 Trumpfwahl | Dialog, wenn der Mensch Geber ist |
| 2026-12-19 | F4 Geberregel | Standardmäßig an, abschaltbar |
| 2026-12-19 | F5 Stirnrunde | Zuerst Runde 1 wie jede Runde; Stirnrunde als Feature in der letzten Entwicklungsphase |
| 2026-12-19 | F8 Bot-Stärke | Gemeint war „dumm“ (leistungsschwach); eine Einstellung Anfänger / Fortgeschritten / Experte, Voreinstellung Fortgeschritten |
| 2026-12-19 | F9 Statistik | Lokale Statistik in Release 2 |
| 2026-12-19 | F10 Sprache der Dokumente | PRD und Implementationsplan dieses Projekts auf Deutsch |
| 2026-12-19 | F1a Bilder | (Bildkarten ersetzt am 2026-12-20 durch RevK) Bube, Dame, König mit eigenen Bildern; Zauberer und Narren zusätzlich mit eigenen Bildern |
| 2026-12-19 | F6 Name | „Augur“; Ordner `augur/`, Dokument `augur-prd.md` |
| 2026-12-19 | F13 Zauberer zuerst | Voreinstellung: die nächste Farbkarte bestimmt die Bedienfarbe (Hausregel); Referenzregel abschaltbar |
| 2026-12-20 | Kartenquelle | Die 52 Farbkarten von RevK (CC0, <https://www.me.uk/cards/>), umgefärbt auf vier Farben, einfaches Pik-Ass, eigene Eckzeichen B/D/K bzw. J/Q/K; ersetzt F7/F1a für Farbkarten. Hut-Icons nach Stilverträglichkeit mit RevK auswählen |
| 2026-12-20 | Zauberer/Narren-Motiv | Hut-Symbole: Zaubererhut und Narrenkappe plus Gestaltungsfarbe und Farbsymbol; Quelle bevorzugt game-icons.net (CC BY 3.0), Credits in den Einstellungen; Flaticon verworfen (5.4, 9.2) |
| 2026-12-20 | Hilfe-Popup | Regeln als Popup mit Hinweis auf die einstellbaren Varianten und die aktiven Einstellungen; Textvorlage `design/spielregeln.md` (5.6) |
| 2026-12-20 | Suchverfahren | Monte-Carlo-Familie beibehalten; austauschbare Varianten A–D (4.6), Auswahl je Stufe durch Verfahrensvergleich H8; kein neuronales Netz in Release 1 |
| 2026-12-20 | Stufenabstand | Die Stufen müssen deutlich verschieden stark sein. Die erste Fassung von „Fortgeschritten“ (500 Rollouts, simulierte Ansage) lag nur 19 Punkte unter Experte (301 gegen 319). Sie wurde ersetzt durch eine schwache Suche (20 Rollouts, heuristische Ansage), die in der Mitte liegt (Messung in `implementation.md`, „Ergebnisse der Bot-Validierung“) |
| 2026-12-20 | F15 Farbthemen | Nur Navy und Dunkelgrün; „Grün“ ist zu hell und wird nicht übernommen |
| 2026-12-20 | F16 Stichanzeige | Querformat: Kästchen, Runden 1–10 gleich groß, 11–15 schmaler, keine Info-Blase. Hochformat: Info-Blase statt Kästchen |
| 2026-12-20 | F18 Hochformat | Spielbares Hochformat auf dem iPad in Phase 13 (Release 1), nicht erst in Release 2 |
| 2026-12-20 | F17 Grundaufteilung | Tisch in der Mitte, Hand unten, Rundeninfo links, Punkte rechts |
| 2026-12-20 | F19 Hüte | Selbst gezeichnete Hüte für Zauberer und Narren; game-icons.net verworfen |
| 2026-12-20 | F20 Kartenfarben | Zweifarbig: Kreuz schwarz wie Pik, Karo rot wie Herz; ersetzt das vierfarbige Blatt aus F1 |
| 2026-12-19 | F14 Stile | Drei Spielstile je Stufe bei gleicher Stärke; statistische Validierung wie in der Python-Version (4.5) |
| 2026-12-21 | Besetzung statt Stile | Ersetzt F14: feste Stärke je Bot, die Einstellung „Gegner“ wählt die Besetzung (4.3) |
| 2026-12-23 | F23 Gestaltung | Entwurf B „Der Bussard“ auf Dunkelgrün für alle Layouts (5.7) |
| 2026-12-23 | F24 Hochformat iPad | Info-Zeile, niedrigerer Tisch, Hand in zwei Reihen mit Kartenbreite nach Kartenzahl (5.2) |
| 2026-12-23 | F21 Geber | Kein Fehler, Geber ist zufällig; keine Änderung |
| 2026-12-23 | F22 iPhone | Ab 11 Karten Hand in drei Reihen; Release 2 |
| 2026-12-23 | F25 Farbthemen | Bussard-Verzierungen in beiden Themen Navy (Gold) und Dunkelgrün (Kupfer) (5.7) |
| 2026-12-23 | F26 Texte | Punktetafel „Spielstand“, Statuszeile „Du bist dran“ |
| 2026-12-23 | F27 iPhone quer | Eigenes kompaktes Layout für niedrige Querformat-Bildschirme, Version 4 (5.2) |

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
- Literatur zu 4.6 (eingesehen als Abstract bzw. Suchauszug, nicht im Volltext; Ausnahme Schumacher/Pleines,
  dort die Zusammenfassung der arXiv-Seite):
  - J. Long, N. R. Sturtevant, M. Buro, T. Furtak: „Understanding the Success of Perfect Information Monte
    Carlo Sampling in Game Tree Search“, AAAI 2010, doi:10.1609/aaai.v24i1.7562.
  - P. I. Cowling, E. J. Powley, D. Whitehouse: „Information Set Monte Carlo Tree Search“, IEEE Trans.
    Computational Intelligence and AI in Games 4(2), 2012, <https://eprints.whiterose.ac.uk/75048/>.
  - C. Solinas, D. Rebstock, M. Buro: „Improving Search with Supervised Learning in Trick-Based Card Games“,
    AAAI 2019, <https://arxiv.org/abs/1903.09604>.
  - D. Rebstock, C. Solinas, M. Buro, N. R. Sturtevant: „Policy Based Inference in Trick-Taking Card Games“,
    IEEE CoG 2019, <https://arxiv.org/abs/1905.10911>.
  - T. Cazenave, V. Ventos: „Optimizing αμ“, 2021, <https://arxiv.org/abs/2101.12639> (Überblick PIMC).
  - J. Schumacher, M. Pleines: „Improving Bidding and Playing Strategies in the Trick-Taking game Wizard
    using Deep Q-Networks“, IEEE CoG 2022, <https://arxiv.org/abs/2205.13834>.
- Python-App PeterWazinski/Wizard, Commit 3f34050, und die deployte Version
  <https://wizard-zyxj.onrender.com/> (angesehen am 2026-12-19).
- Adrian Kennard (RevK): „SVG Vector Playing Cards“, Blogbeitrag Juni 2018,
  <https://www.revk.uk/2018/06/>, gelesen am 2026-12-20; Karten unter <https://www.me.uk/cards/> (Seite
  noch nicht selbst geprüft).
- OpenGameArt: „Classic 4-Color Poker Deck (SVG)“, Heratexx, CC0,
  <https://opengameart.org/content/classic-4-color-poker-deck-svg>; Kenney „Playing Cards Pack“, CC0,
  <https://kenney.nl/assets/playing-cards-pack>; SVG-cards (David Bellot, LGPL 2.1),
  <https://github.com/htdebeer/SVG-cards>; alle gelesen am 2026-12-20.
- game-icons.net: „About“, Lizenz CC BY 3.0 und Vorschlag für die Namensnennung,
  <https://game-icons.net/about.html>, gelesen am 2026-12-20.
- Flaticon: Nutzungsbedingungen <https://www.flaticon.com/legal> (Abschnitte 8.1, 8.3) und Preisseite
  <https://www.flaticon.com/pricing>, gelesen am 2026-12-20.
