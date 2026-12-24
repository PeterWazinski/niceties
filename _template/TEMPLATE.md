# Vorlage für Web-Spiele (JS-PWA)

Gerüst für ein kleines Browser-Spiel als offline-fähige PWA: statisches HTML/CSS/ES-Module, kein Framework,
kein Build-Schritt, JSDoc-Typen mit `tsc`-Prüfung, Unit-Tests mit `node --test`, E2E mit Playwright
(WebKit für iPhone/iPad, Chromium für Desktop), Tests auf GitHub Actions. Abgeleitet aus Augur.
Diese Datei verschwindet beim Einrichten.

## Neues Projekt anlegen

**In niceties** (Projekt als Ordner):

```
cp -r _template meinspiel
cd meinspiel
node tools/init.mjs meinspiel "Mein Spiel"
npm install
node tools/make-icons.mjs        # Platzhalter-Icons mit dem Anfangsbuchstaben
npm test && npm run typecheck && npx playwright test --project=desktop
```

Danach: Eintrag in der Projekttabelle von `../README.md`, Port in `playwright.config.js` prüfen (je Projekt
ein eigener), Branch anlegen, committen, pushen. Der Workflow `.github/workflows/meinspiel.yml` läuft ab dem
ersten Push.

**Als eigenes Repo:** auf GitHub „Use this template“ beim Repo `template-js-pwa`, klonen, im Repo-Ordner
`node tools/init.mjs <slug> "<Titel>"`, weiter wie oben. Der Workflow heißt dann `.github/workflows/ci.yml`.
Für GitHub Pages in den Repo-Einstellungen „Pages → Deploy from branch → main“ wählen.

## Was `init.mjs` tut

- ersetzt `__SLUG__` (Ordnername, Präfix für Cache und `localStorage`) und `__TITLE__` in allen Textdateien,
- schreibt den Workflow aus `ci/workflow.yml` an die Wurzel des Repos (Git-Identität für die
  Baseline-Commits aus `git config`),
- löscht `ci/`, `TEMPLATE.md` und sich selbst.

## Was drin ist

| Datei | Zweck |
|---|---|
| `CLAUDE.md` | Projektregeln für Claude: Sprache, Git-Identität, Technik, Tests, Ablauf |
| `design/PRD.md`, `design/implementation.md` | Gerüste für Anforderungen und Plan |
| `index.html`, `css/`, `js/` | lauffähige Demo (gesäter Würfel, zwei Themen, de/en, Einstellungen gespeichert) |
| `js/rng.js` | gesäter Zufall (mulberry32), `?seed=` in der Adresse |
| `js/i18n.js`, `js/storage.js` | Texte de/en, `localStorage` mit Rückfall |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA: Precache, `VERSION`, Update mit einmaligem Neuladen |
| `tests/unit/` | Zufall, Texte, Speicher, Precache-Liste = genutzte Dateien, `VERSION` = `APP_VERSION` |
| `tests/e2e/` | Laden ohne Fehler, Layout, Seed, Einstellungen, axe, offline, Manifest |
| `tools/check-version.mjs` | `VERSION` erhöht, wenn sich ausgelieferte Dateien gegenüber `main` geändert haben |
| `tools/make-icons.mjs` | App-Icons aus einem SVG |
| `ci/workflow.yml` | Vorlage für GitHub Actions |

## Arbeitsweise

PRD und Plan beschreiben den aktuellen Stand, keine Entscheidungsgeschichte (die steht in Git). Gearbeitet
wird auf Branches; jeder Push startet die volle Testsuite auf GitHub Actions; nach `main` (= Auslieferung)
kommt nur, was grün war, mit `git merge --no-ff`. Auf `main` laufen nur die schnellen Prüfungen.
