# Augur

Stichspiel mit Vorhersage für den Browser: ein Mensch gegen drei Bots, offline-fähige PWA für iPad,
iPhone und Desktop-Browser. Re-Engineering der Python-App
[PeterWazinski/Wizard](https://github.com/PeterWazinski/Wizard). Die allgemeinen Arbeitsregeln des Repos
(Phasen, Kästchen, Test-Gate, Commit nach grünen Tests) stehen in [../CLAUDE.md](../CLAUDE.md) und gelten
auch hier.

- **Spezifikation:** [design/augur-prd.md](design/augur-prd.md) – aktueller Soll-Stand und Weiterentwicklung,
  ohne Entscheidungsgeschichte (die steht in Git). Vor jeder Verhaltensänderung den passenden Abschnitt lesen
  und im selben Commit mitpflegen.
- **Plan und Stand:** [design/implementation.md](design/implementation.md) – Arbeitsregeln, Testumgebung,
  Stand, offene Punkte mit Kästchen, Bot-Validierung, Risiken.
- **Spielregeln:** [design/spielregeln.md](design/spielregeln.md) – Textvorlage für das Hilfe-Popup
  (PRD 5.6), in eigenen Worten nach AMIGO 02454, mit den einstellbaren Varianten.
- **Referenzmaterial:** [design/reference/](design/reference/) (Screenshots der alten App; in Phase 0
  ergänzt um vollständige Aufnahmen, Bot-Vergleichswerte und Spielverläufe).

## Stand (2027-01-01)

**Release 1.2** (Version 9, 2027-01-01, Tag `augur-1.2`) ist ausgeliefert. Neu gegenüber 1.1: große Eckzeichen auf dem iPhone (Trumpf, Handkarten, Stich), im iPad-Hochformat beim
Trumpf; neues Ansagefenster wie am Tisch; Knopf „Neues Spiel“ in der Titelzeile; Pokale am Spielende; Bots rechnen
in der Seite, falls der Worker nicht anläuft. Auf dem iPhone vom Nutzer angesehen.

**Release 1.1** (Version 7, 2026-12-27: Bussard auch auf Kartenrückseite und App-Icon; davor Release 1.0,
Version 6, 2026-12-25, Tag `augur-1.0`): Release-1-Umfang (Regeln, Bots in drei Stufen, Karten, Dialoge, Stirnrunde,
offline-fähige PWA) plus iPad hoch überarbeitet, iPhone quer und hoch, Bussard-Gestaltung in beiden Themen. Ausgeliefert
unter <https://peterwazinski.github.io/niceties/augur/>. Auf iPhone (quer und hoch) und iPad vom
Nutzer geprüft (2026-12-25). Offline und Bot-Tempo auf dem iPad in Ordnung, Layout abgenommen. Weiter geht es mit
„Weiterentwicklung“ in implementation.md (Statistik, Bot-Besetzungen, tiefere Suche) und mit „Nach dem Release“. Gearbeitet wird auf dem
Windows-Laptop in VS Code (`augur.code-workspace`) oder in der Claude-Sandbox; getestet wird auf GitHub Actions.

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
  selbst gestaltet (Bussard-Medaillon, wie das App-Icon). Alle fremden Ressourcen in `assets/LICENSES.md` und unter „Credits“ in den Einstellungen. Flaticon verworfen
  (Weitergabeverbot, öffentliches Repo); die PNGs der Python-App (Byron Knoll) werden nicht übernommen.

## Tests auf GitHub Actions (ab 2026-12-24)

Die volle Testsuite (Unit, Typprüfung, alle Playwright-Projekte in Chromium und WebKit) läuft auf GitHub
Actions: [../.github/workflows/augur.yml](../.github/workflows/augur.yml). Damit kann von überall entwickelt
werden (Laptop, iPad mit Claude, Claude-Sandbox); das Test-Gate ist der Lauf auf GitHub, nicht ein Rechner.

- **Auslöser:** jeder Push und jeder Pull Request, der etwas unter `augur/` oder den Workflow ändert. Andere
  Projekte des Repos lösen ihn nicht aus. Kein Branch-Schutz (Vorgabe des Nutzers). Auf `main` laufen nur die
  schnellen Prüfungen (Version, Unit, Typprüfung); dorthin kommt nur, was auf dem Branch grün war.
- **Versionsprüfung** (`tools/check-version.mjs`, lokal `npm run check:version`): ändern sich ausgelieferte
  Dateien gegenüber `main`, muss `VERSION` in `sw.js` höher sein; `APP_VERSION` in `js/config.js` gleich.
- **Ohne Testlauf pushen** (nur für Doku oder wenn der Stand schon getestet ist): `[skip ci]` in die
  Commit-Nachricht. Für die Auslieferung den Branch mit `git merge --no-ff` nach `main` bringen, damit der
  Merge-Commit ohne `[skip ci]` oben liegt (sonst überspringt GitHub womöglich auch den Pages-Build).
- **Ablauf:** größere Arbeit auf einem Branch (z. B. `augur-v5`), Commit, Push, Lauf grün abwarten, erst
  dann nach `main` mergen (= Auslieferung auf GitHub Pages). Repo-Regel „nie rot committen“ gilt für `main`;
  auf dem Branch darf ein roter Lauf stehen, solange er im selben Feature behoben wird.
- **Status ansehen:** Reiter „Actions“ im Repo; fehlgeschlagene Tests erscheinen dort als Annotationen
  (Reporter `github`), die Spuren als Artefakt `playwright-results`. Ohne Anmeldung lesbar über
  `https://api.github.com/repos/PeterWazinski/niceties/actions/runs?branch=<branch>` und die
  Check-Run-Annotationen (so liest Claude in der Sandbox die Ergebnisse; dort ist kein gültiges GitHub-Token).
- **Screenshot-Baselines nur für Linux** (`*-linux.png`), erzeugt auf GitHub Actions: ein Push, dessen
  Commit-Nachricht `[update-snapshots]` enthält, lässt die Suite mit `--update-snapshots` laufen und committet die
  Bilder auf denselben Branch, als Peter Wazinski. Danach `git pull` und die Bilder ansehen. Lokal (Windows,
  Sandbox) vergleicht Playwright keine Screenshots (`ignoreSnapshots` ohne `CI`); alle anderen Prüfungen dieser
  Tests laufen trotzdem. Die früheren `*-win32.png` sind entfernt.
- **Lokal** bleibt alles wie gehabt (`npm test`, `npm run typecheck`, `npx playwright test --project=…`), zum
  Iterieren. Ein vollständiger lokaler Lauf vor dem Push ist nicht mehr nötig.
- **Echte Geräte:** WebKit unter Linux ist nicht Safari. Vor einer Auslieferung einmal auf iPad und iPhone
  ansehen (Prüfliste Phase 12).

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
| Farbthema | Navy (Voreinstellung, Gold), Dunkelgrün (Kupfer), beide mit Bussard-Verzierungen – Werte in PRD 5.3 |
| Grundaufteilung | Tisch Mitte, Hand unten, Rundeninfo links, Punkte rechts (PRD 5.2); Federn als Stichanzeige, Runden 1–10 gleich breit; iPad hoch und iPhone (quer und hoch) mit Info-Blase und Spielstand-Zeile |
| Statistik | Release 2 |

## Wissen aus der Analyse der Python-App

Python-App, Commit `3f34050` (Hintergrund für die Bots; die Befunde sind in Augur umgesetzt):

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

## Python-App lokal (nur für Vergleiche)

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
npm run check:version                      # VERSION gegenüber origin/main erhöht?
npx playwright test --project=desktop      # E2E, ein Projekt
npx playwright test --project=iphone-landscape   # iPhone quer (phone-landscape.spec.js)
npx playwright test --project=iphone             # iPhone hoch (phone-portrait.spec.js)
npm run test:e2e                           # E2E, alle Projekte
node tests/e2e/server.js                   # Dev-Server, z. B. http://localhost:4175/
npm run bot-eval -- --help                 # Bot-Simulator (Phase 6)
```

## Was beißt

- Vor einem neuen Branch `git fetch`: ein veraltetes `origin/main` führte zu einer doppelt vergebenen Version.
- `[update-snapshots]`: die von CI committeten Baselines lösen keinen Lauf aus. Danach `git pull`, Bilder ansehen und
  mit dem nächsten Push gegen sie vergleichen lassen.
- Echtes Safari verwirft ungültiges CSS ganz (`justify-content: safe space-evenly`), Playwright-WebKit nahm es an.
- Wackelige Tests mit `--repeat-each=30` nachstellen. So gefunden: WebKit startet den Bot-Worker selten ohne
  Fehlermeldung nicht (PRD 4.2).
- Ansehen auf iPad/iPhone vor dem Push: `node tests/e2e/server.js`, dann `http://<IP des Laptops>:4175/` im selben
  WLAN (ohne Offline-Modus, da kein https).
- Release-Tags klein (`augur-1.2`); der Tag `Augur-1.1` weicht davon ab.
- `design/scribble.txt` sind die Notizen des Nutzers: nicht bearbeiten.
- Service Worker: bei jeder Änderung an ausgelieferten Dateien `VERSION` in `sw.js` erhöhen, sonst
  behalten installierte iPad-Kopien die alte Version.
- Übersprungene Tests sind verboten; Tests, die nur in bestimmten Playwright-Projekten sinnvoll sind
  (Layout, Screenshots), über eigene Spec-Dateien und `testMatch`/`testIgnore` zuordnen.
- Golden Traces aus der Python-App spiegeln deren Regeln: Variante „nächste Farbkarte bestimmt“ und
  automatische Trumpfwahl. Aufgezeichnete Entscheidungen nachspielen, nicht neu berechnen.
- Regeltext im Hilfe-Dialog in eigenen Worten schreiben, nicht aus der AMIGO-Anleitung übernehmen.
- Die private Analyse aus dem Konzeptions-Dialog (claude.ai-Artefakt) ist von VS Code aus nicht
  erreichbar; alles Nötige steht in dieser Datei und in der PRD.
