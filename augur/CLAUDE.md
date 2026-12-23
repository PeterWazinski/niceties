# Augur

Stichspiel mit Vorhersage für den Browser: ein Mensch gegen drei Bots, offline-fähige PWA für iPad
(Querformat) und Full-HD-Browser. Re-Engineering der Python-App
[PeterWazinski/Wizard](https://github.com/PeterWazinski/Wizard). Die allgemeinen Arbeitsregeln des Repos
(Phasen, Kästchen, Test-Gate, Commit nach grünen Tests) stehen in [../CLAUDE.md](../CLAUDE.md) und gelten
auch hier.

- **Spezifikation:** [design/augur-prd.md](design/augur-prd.md) – vor jeder Verhaltensänderung den
  passenden Abschnitt lesen und bei Änderungen mitpflegen. Alle Entscheidungen: PRD 13.
- **Plan und Stand:** [design/implementation.md](design/implementation.md) – Phasen 0–13 mit Kästchen; die
  Datei zeigt immer den wahren Stand.
- **Spielregeln:** [design/spielregeln.md](design/spielregeln.md) – Textvorlage für das Hilfe-Popup
  (PRD 5.6), in eigenen Worten nach AMIGO 02454, mit den einstellbaren Varianten.
- **Referenzmaterial:** [design/reference/](design/reference/) (Screenshots der alten App; in Phase 0
  ergänzt um vollständige Aufnahmen, Bot-Vergleichswerte und Spielverläufe).

## Stand (2026-12-20; Version 4 siehe unten)

Phasen 0–11 und 13 sind umgesetzt (Kernlogik, Bots mit drei validierten Stufen, Karten, Spieltisch, Dialoge,
offline-fähige PWA, Stirnrunde, spielbares Hochformat auf dem iPad); die Seite ist unter
<https://peterwazinski.github.io/niceties/augur/> ausgeliefert. Den genauen Stand zeigt
[design/implementation.md](design/implementation.md). **Offen:** Phase 12 – die Prüfungen auf dem echten iPad
(Leistung, Prüfliste, Homescreen und Flugmodus) und die Abnahme der Screenshots durch den Nutzer; danach Release 1.0.
Gearbeitet wird auf dem Windows-Laptop in VS Code (`augur.code-workspace` öffnen).

## Verbindliche Vorgaben des Nutzers

- **Sprache:** PRD, Plan und diese Datei auf Deutsch. Code, Bezeichner und Commit-Nachrichten
  englisch. Spieloberfläche zweisprachig (de/en), Startsprache = Gerätesprache.
- **Git:** Author und Committer immer `Peter Wazinski <p.wazinski@gmx.de>`. **Keine**
  `Co-Authored-By`- oder Claude-Zeilen in Commit-Nachrichten. Claude wird nur einmal im
  `augur/README.md` als Mitwirkender erwähnt. Nachricht: `Augur: …`, in Phasen `Augur: Phase N – <Titel>`.
- **Technik:** ES-Module + JSDoc-Typen + `checkJs`/`strict` (Prüfung mit `tsc --noEmit`), kein Framework,
  kein Build-Schritt. Begründung im Dialog: der Code läuft direkt im Browser und auf GitHub Pages; der
  TypeScript-Prüfer liefert dieselbe Typsicherheit über JSDoc und `@import`.
- **Name:** „Augur“. Verworfen: „Lizard“ (gleichnamiges Online-Spiel mit demselben Prinzip existiert),
  „Blizzard“ (bekannte Spielemarke). Nicht „Wizard“, keine AMIGO-Begriffe oder -Grafiken.
- **Karten:** 52 Farbkarten von **RevK** (Adrian Kennard, <https://www.me.uk/cards/>, CC0; Bildkarten nach
  einem gemeinfreien Blatt um 1870), Variante mit einfachem Pik-Ass, **zweifarbig** (Pik und Kreuz
  schwarz, Herz und Karo rot; Vorgabe des Nutzers, das vierfarbige Blatt irritierte), Eckzeichen B/D/K/A
  (de) bzw. J/Q/K/A (en); Ass höchste. Zauberer und Narren mit **selbst gezeichnetem Hut** (Zaubererhut
  bzw. Narrenkappe, vom Nutzer ausgewählt) plus Farbsymbol, Buchstaben Z/N (de) bzw. W/J (en). Rückseite
  selbst gestaltet. Alle fremden Ressourcen in `assets/LICENSES.md` und unter „Credits“ in den Einstellungen. Flaticon verworfen
  (Weitergabeverbot, öffentliches Repo); die PNGs der Python-App (Byron Knoll) werden nicht übernommen.

## Version 4: Entwicklung in der Sandbox, Tests auf dem Laptop (ab 2026-12-23)

Vereinbart mit dem Nutzer: Claude entwickelt Version 4 in einer Linux-Sandbox (claude.ai), der Nutzer schließt
die Tests auf dem Windows-Laptop ab. Grund: In der Sandbox gibt es nur Chromium, WebKit (iPhone/iPad-Projekte)
lässt sich dort nicht laden.

- **Branch `augur-v4`.** Alle Arbeit von Version 4 läuft dort; `main` (= GitHub Pages) bleibt unberührt, bis
  der Laptop die volle Testsuite grün meldet. So gilt „nie rot committen“ weiter für `main`.
- **In der Sandbox geprüft** vor jedem Commit: `npm test`, `npm run typecheck`, E2E der Projekte `desktop`
  und `desktop-fullhd` (mit vorinstalliertem Chromium und Linux-Screenshot-Baselines außerhalb des Repos).
  Layouts für iPhone und iPad werden dort nur in Chromium mit passender Fenstergröße angesehen.
- **Ein Commit je Feature** auf `augur-v4`, Nachricht `Augur: v4 – <feature>`, danach Push. Im Plan
  (`design/implementation.md`, Abschnitt „Version 4“) steht bei jedem Punkt eine Zeile **Sandbox:** mit Commit,
  geprüften Projekten und dem, was auf dem Laptop noch offen ist. Das Kästchen bleibt leer, bis alle Tests
  (auch WebKit) grün sind (Repo-Regel 2).
- **Auf dem Laptop** (Git Bash im Ordner `augur`):

  ```
  git fetch && git switch augur-v4 && git pull
  npm ci
  npm test && npm run typecheck
  npm run test:e2e                                  # alle Projekte; Laufzeit ca. 10 min
  npx playwright test --update-snapshots <spec>     # nur wo der Plan „Baseline neu“ nennt; Bilder ansehen!
  ```

  Bei Fehlern: Ursache beheben (oder Claude mit Log und Screenshot fragen), dann Kästchen abhaken, Commit
  `Augur: v4 – laptop tests for <feature>`, Push. Wenn alle Punkte von Version 4 grün sind: `git switch main`,
  `git merge --ff-only augur-v4`, `sw.js`-`VERSION` prüfen, Push (= Auslieferung).
- Die Windows-Baselines (`*-win32.png`) erzeugt nur der Laptop. Ändert ein Feature das Layout, schlagen die
  betroffenen Screenshot-Tests dort zunächst erwartbar fehl; der Plan nennt sie beim jeweiligen Punkt.

## Spielregeln und Voreinstellungen in Kürze

Referenz: AMIGO *Wizard*, Regel 02454 (PRD 3). Abweichungen und Einstellungen:

| Punkt | Festlegung |
|---|---|
| Spieler | fest 4: Mensch + 3 Bots (links, oben, rechts) |
| Rundenzahl | 3 / 10 / 15, **Voreinstellung 10**; 3 dient manuellen Tests des Spielendes |
| Letzte Runde | **immer ohne Trumpf**, auch bei 3 oder 10 Runden (bewusst, zum Testen) |
| Zauberer als Trumpfkarte | Geber wählt; Mensch per Dialog, Bot nach meisten Karten |
| Geberregel | **an** (letzter Bieter darf die Summe nicht auf die Stichzahl bringen), abschaltbar |
| Zauberer zuerst | Voreinstellung: **nächste Farbkarte bestimmt die Bedienfarbe** (Hausregel des Nutzers); Referenzregel „frei“ wählbar |
| Stirnrunde | Variante für Runde 1 (eigene Karte verdeckt, Bot-Karten offen), umgesetzt in Phase 13, Voreinstellung an |
| Gegner | Leicht / **Mittel** / Schwer wählt die Besetzung aus Bots fester Stärke (PRD 4.3), keine Stile am Tisch |
| Farbthema | Navy (Voreinstellung, Gold), Dunkelgrün (Kupfer), beide mit Bussard-Verzierungen – Werte in PRD 5.7 (ab Version 4); „Grün“ wird nicht übernommen |
| Grundaufteilung | Tisch Mitte, Hand unten, Rundeninfo links, Punkte rechts (PRD 5.2); Stichkästchen: Runden 1–10 gleich groß, 11–15 schmaler; Hochformat (Phase 13) Info-Blase |
| Statistik | Release 2 |

## Wissen aus der Analyse der Python-App

Python-App gelesen bei Commit `3f34050` (nicht ausgeführt; in Phase 0 am laufenden Code prüfen):

- Spiel- und Bot-Logik sind klein (`engine/` + `bots/` ≈ 1.850 Zeilen); die WebSocket-/Session-Schicht der
  NiceGUI-App entfällt vollständig.
- Der „ISMCTS“-Bot baut faktisch nur eine Baumebene: UCB über die eigenen Karten, dann Rollouts mit einer
  einfachen Heuristik, Belohnung 1/0 für getroffene Ansage. Ansagen sind immer heuristisch.
- Fehler, die Augur behebt: Zauberer bzw. Narren gelten als gleiche Objekte, daher bekommen Gegner in
  der Determinisierung keine, sobald der Bot einen hält oder sieht; Void-Tracking und Bid-Priors sind
  konfiguriert, aber nicht verdrahtet (Doku `BOT_STRATEGY.md` behauptet das Gegenteil); Rundenende-Prüfung
  im Rollout logisch falsch (funktioniert zufällig); Risikokomponente der Ansage ungeseedet;
  `_play_to_win` prüft die Hand von Spieler 0.
- Suchverfahren für Augur (PRD 4.6, entschieden 2026-12-20): Monte-Carlo-Familie beibehalten, vier
  austauschbare Varianten über `play.algorithm` – A Port (PIMC + UCB), B + Inferenz und Ansage per
  Simulation, C + exakte Endspielsuche, D IS-MCTS. Welche Variante eine Stufe nutzt, entscheidet der
  Verfahrensvergleich H8 in Phase 6. Kein neuronales Netz in Release 1.
- Statistische Bot-Tests der Python-Version: `docs/bot_eval.ipynb` (t-Test, Chi-Quadrat, 100 Spiele je
  Konfiguration) mit `tests/core/test_bot_performance.py` und `scripts/evaluate_bots.py`. Der Import im
  Notebook zeigt noch auf `tests.test_bot_performance` und muss korrigiert werden. Die Python-Suche ist
  über Zeit begrenzt; Augur begrenzt über Rollout-Anzahl (reproduzierbar auf jedem Rechner).

## Python-App lokal (für Phase 0)

```
git clone https://github.com/PeterWazinski/Wizard.git    # neben niceties, siehe Workspace
cd Wizard
python -m venv .venv
.venv\Scripts\activate                                    # PowerShell; Git Bash: source .venv/Scripts/activate
pip install -r requirements.txt
python -m web_app.main                                    # Web-App auf http://localhost:8080
python main_arcade.py                                     # Desktop-Version
python scripts/evaluate_bots.py --round-robin --games 100 --rounds 15
```

Die deployte Version auf <https://wizard-zyxj.onrender.com/> braucht etwa 90 s zum Hochfahren und nahm im
Cloud-Browser keine Klicks an; für Screenshots die lokale App verwenden.

## Befehle (ab Phase 1, in diesem Ordner)

```
npm test                                   # Unit-Tests
npm run typecheck                          # JSDoc-Typprüfung
npx playwright test --project=desktop      # E2E, ein Projekt
npx playwright test --project=iphone-landscape   # iPhone quer (Version 4, nur phone-landscape.spec.js)
npm run test:e2e                           # E2E, alle Projekte
node tests/e2e/server.js                   # Dev-Server, z. B. http://localhost:4175/
npm run bot-eval -- --help                 # Bot-Simulator (Phase 6)
```

## Was beißt

- Service Worker: bei jeder Änderung an ausgelieferten Dateien `VERSION` in `sw.js` erhöhen, sonst
  behalten installierte iPad-Kopien die alte Version.
- Übersprungene Tests sind verboten; Tests, die nur in bestimmten Playwright-Projekten sinnvoll sind
  (Layout, Screenshots), über eigene Spec-Dateien und `testMatch`/`testIgnore` zuordnen.
- Golden Traces aus der Python-App spiegeln deren Regeln: Variante „nächste Farbkarte bestimmt“ und
  automatische Trumpfwahl. Aufgezeichnete Entscheidungen nachspielen, nicht neu berechnen.
- Regeltext im Hilfe-Dialog in eigenen Worten schreiben, nicht aus der AMIGO-Anleitung übernehmen.
- Die private Analyse aus dem Konzeptions-Dialog (claude.ai-Artefakt) ist von VS Code aus nicht
  erreichbar; alles Nötige steht in dieser Datei und in der PRD.
