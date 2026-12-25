# __TITLE__

Kurzbeschreibung des Projekts in zwei Sätzen. Die allgemeinen Regeln des Repos (falls vorhanden:
[../CLAUDE.md](../CLAUDE.md)) gelten auch hier.

- **Spezifikation:** [design/PRD.md](design/PRD.md) – aktueller Soll-Stand, ohne Entscheidungsgeschichte. Vor
  jeder Verhaltensänderung den passenden Abschnitt lesen und im selben Commit mitpflegen.
- **Plan und Stand:** [design/implementation.md](design/implementation.md) – Arbeitspunkte mit Kästchen; zeigt
  immer den wahren Stand.

## Verbindliche Vorgaben des Nutzers

- **Sprache:** PRD, Plan und diese Datei auf Deutsch. Code, Bezeichner und Commit-Nachrichten englisch.
  Oberfläche zweisprachig (de/en), Startsprache = Gerätesprache.
- **Git:** Author und Committer immer `__GIT_NAME__ <__GIT_EMAIL__>`. **Keine** `Co-Authored-By`- oder
  Claude-Zeilen in Commit-Nachrichten; Claude wird nur einmal im `README.md` erwähnt. Nachricht:
  `__TITLE__: <imperativ, kurz>`.
- **Technik:** statisches HTML/CSS + ES-Module, JSDoc-Typen mit `checkJs`/`strict` (`tsc --noEmit`), kein
  Framework, kein Build-Schritt, keine neuen Abhängigkeiten ohne Grund. Keine Werbung, kein Tracking, keine
  Netzwerkanfragen nach dem ersten Laden.
- **Logik zuerst:** Spiellogik in Modulen ohne DOM (unter Node testbar); nur View, Eingabe und Speicher fassen
  das DOM an. Aller Zufall über `js/rng.js` mit Seed; E2E-Tests öffnen die Seite mit `?seed=`.
- **Texte** nur über `js/i18n.js`.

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

## Release-Checkliste

„Release“ (oder „finale Tests, Doku, pushen“) heißt alles hier, in dieser Reihenfolge:

1. **Umfang:** Wünsche aus der letzten Rückmeldung sind drin; offene Kästchen im Plan sind erledigt oder
   haben einen Vermerk, warum nicht.
2. **Version:** `VERSION` in `sw.js` und `APP_VERSION` in `js/config.js` sind höher als auf `main`
   (`npm run check:version`).
3. **Tests, die zum Release gehören:** ganzes Spiel offline, keine Netzwerkanfrage nach dem ersten Laden, axe
   in jedem Layout und Dialog, ein Zug nur mit der Tastatur, beide Sprachen, geänderte Voreinstellungen.
4. **Doku im selben Commit:** PRD (aktuelles Verhalten, Voreinstellungen), Plan (Kästchen, Stand), Hilfetexte in
   der App, `README.md` (Spiel-Link), diese Datei, gegebenenfalls die Projekttabelle in `../README.md`. Abgehakt
   wird nur, was getestet oder vom Nutzer bestätigt ist; nicht gemachte Geräteprüfungen bleiben offen.
5. **Alle Tests lokal grün:** die Zusammenfassung lesen („failed“, „flaky“, „skipped“), nicht nur den Exit-Code.
6. **Commit und Push des Branches**, auf den grünen Lauf auf GitHub warten. Neue Screenshot-Baselines ansehen,
   danach ein weiterer Lauf, der gegen sie vergleicht.
7. **Ausliefern:** `git merge --no-ff` nach `main`, Push, schnelle Prüfungen und GitHub Pages abwarten.
8. **Live-Seite ansehen:** Sie lädt, zeigt die neue Version und ist spielbar.
9. **Release-Tag** (bei einem Release mit Nummer, z. B. 1.0): annotierter Tag auf den Merge-Commit in `main`,
   `git tag -a __SLUG__-1.0 <commit> -m "__TITLE__ release 1.0"`, dann `git push origin __SLUG__-1.0`; den
   gemergten Release-Branch auf GitHub löschen (`git push origin --delete <branch>`).
10. **Bericht:** was neu ist, was offen bleibt, was der Nutzer auf den Geräten prüfen soll.

## Was beißt

- Service Worker: ohne höhere `VERSION` behalten installierte Kopien (Homescreen) die alte Fassung.
- Die Precache-Liste in `sw.js` muss genau den genutzten Dateien entsprechen (Unit-Test); neue Dateien dort
  eintragen, auch Schriften und Bilder aus CSS.
- WebKit unter Linux ist nicht Safari: vor einer Auslieferung auf echtem iPad/iPhone ansehen (Safe Areas,
  Masken, Container-Abfragen).
- Playwright: Elemente mit `aria-disabled` gelten für `click()` als nicht bedienbar; WebKit geht bei Backspace
  ohne Fokus in der Historie zurück.
