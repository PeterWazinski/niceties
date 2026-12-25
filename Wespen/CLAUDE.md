# 6 Wespen sind zu viel

Karten-Ablegespiel für den Browser nach dem Prinzip von „6 nimmt!“: ein Mensch gegen 3 Bots, offline-fähige PWA.
Release 1.0 ist ausgeliefert, Änderungswünsche stehen im Plan unter „Nach dem Release“; manches ist aus [../augur/](../augur/) übernommen. Die allgemeinen Regeln des Repos
([../CLAUDE.md](../CLAUDE.md)) gelten auch hier.

- **Spezifikation:** [design/wespen-prd.md](design/wespen-prd.md) – aktueller Soll-Stand, ohne Entscheidungsgeschichte. Vor
  jeder Verhaltensänderung den passenden Abschnitt lesen und im selben Commit mitpflegen.
- **Plan und Stand:** [design/implementation.md](design/implementation.md) – Arbeitspunkte mit Kästchen; zeigt
  immer den wahren Stand.

## Verbindliche Vorgaben des Nutzers

- **Sprache:** PRD, Plan und diese Datei auf Deutsch. Code, Bezeichner und Commit-Nachrichten englisch.
  Oberfläche zweisprachig (de/en), Startsprache = Gerätesprache.
- **Git:** Author und Committer immer `Peter Wazinski <p.wazinski@gmx.de>`. **Keine** `Co-Authored-By`- oder
  Claude-Zeilen in Commit-Nachrichten; Claude wird nur einmal im `README.md` erwähnt. Nachricht:
  `Wespen: <imperativ, kurz>`, je Phase `Wespen: phase N – <title>`.
- **Technik:** statisches HTML/CSS + ES-Module, JSDoc-Typen mit `checkJs`/`strict` (`tsc --noEmit`), kein
  Framework, kein Build-Schritt, keine neuen Abhängigkeiten ohne Grund. Keine Werbung, kein Tracking, keine
  Netzwerkanfragen nach dem ersten Laden.
- **Logik zuerst:** Spiellogik in Modulen ohne DOM (unter Node testbar); nur View, Eingabe und Speicher fassen
  das DOM an. Aller Zufall über `js/rng.js` mit Seed; E2E-Tests öffnen die Seite mit `?seed=`.
- **Texte** nur über `js/i18n.js`; Spielregeln in `design/spielregeln.md` und `design/rules-en.md` ändern, danach
  `npm run build:rules`.

## Ablauf und Tests

- Arbeit auf einem Branch; jeder Push startet die volle Testsuite auf GitHub Actions
  (`.github/workflows/` an der Wurzel des Repos). Status ohne Anmeldung:
  `https://api.github.com/repos/<owner>/<repo>/actions/runs?branch=<branch>`, Fehler als Check-Run-Annotationen.
- Ein Arbeitspunkt ist fertig, wenn Unit, Typprüfung und alle Playwright-Projekte grün sind; dann Kästchen im
  Plan abhaken, Commit, Push. Keine `test.skip`/`.only`, `retries: 0`; ein wackeliger Test wird repariert.
- **Auslieferung:** Branch mit `git merge --no-ff` nach `main`. Ändern sich ausgelieferte Dateien, vorher
  `VERSION` in `sw.js` und `APP_VERSION` in `js/config.js` gemeinsam erhöhen (`npm run check:version` prüft das,
  der Workflow ebenso). Auf `main` laufen nur die schnellen Prüfungen.
- **Screenshot-Baselines** nur für Linux, erzeugt auf GitHub Actions: Commit-Nachricht mit `[update-snapshots]`;
  der Workflow committet die Bilder auf den Branch, danach `git pull` und ansehen. Lokal werden Screenshots nicht
  verglichen. `[skip ci]` überspringt einen Lauf (nur für Doku).
- Lokal zum Iterieren: `npm test`, `npm run typecheck`, `npx playwright test --project=desktop`.

## Was beißt

- Service Worker: ohne höhere `VERSION` behalten installierte Kopien (Homescreen) die alte Fassung.
- Die Precache-Liste in `sw.js` muss genau den genutzten Dateien entsprechen (Unit-Test); neue Dateien dort
  eintragen, auch Schriften und Bilder aus CSS.
- WebKit unter Linux ist nicht Safari: vor einer Auslieferung auf echtem iPad/iPhone ansehen (Safe Areas,
  Masken, Container-Abfragen).
- Playwright: Elemente mit `aria-disabled` gelten für `click()` als nicht bedienbar; WebKit geht bei Backspace
  ohne Fokus in der Historie zurück.
