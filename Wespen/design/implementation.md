# 6 Wespen sind zu viel – Implementationsplan

Setzt [wespen-prd.md](wespen-prd.md) um; „PRD 3.1“ verweist auf deren Abschnitte. Zeigt nur, was gilt und was offen ist;
der Verlauf steht in Git.

## Arbeitsregeln

1. Arbeit auf einem Branch; jeder Push startet die volle Testsuite auf GitHub Actions.
2. **Testtor je Arbeitspunkt:** `npm test`, `npm run typecheck`, alle Playwright-Projekte grün; keine
   übersprungenen Tests, `retries: 0`; neue Tests decken den Punkt ab.
3. Kästchen abhaken, wenn geliefert und grün; diese Datei gehört zum Commit.
4. Auslieferung: `VERSION`/`APP_VERSION` erhöhen, `git merge --no-ff` nach `main`.

## Testumgebung

| Projekt | Gerät | Was läuft |
|---|---|---|
| `iphone` | iPhone 13, WebKit | alle Specs |
| `iphone-landscape` | iPhone 13 quer, WebKit | alle Specs |
| `ipad-portrait` | iPad gen 7 hoch, WebKit | alle Specs |
| `ipad-landscape` | iPad gen 7 quer, WebKit | alle Specs |
| `desktop` | Chromium 1280 × 800 | alle Specs |

Specs, die nur auf bestimmten Geräten Sinn ergeben, bekommen eigene Dateien und werden in
`playwright.config.js` per `testIgnore`/`testMatch` zugeordnet.

## Phasen

### Phase 1 – Gerüst (aus der Vorlage)

- [x] Projekt aus der Vorlage angelegt (`tools/init.mjs`)
- [ ] PRD vom Nutzer freigegeben (offene Fragen in PRD 12)
- [ ] Icons gezeichnet (`tools/make-icons.mjs`; bisher Platzhalter „6“)

Die folgenden Phasen sind noch die Platzhalter der Vorlage; sie werden nach der Freigabe der PRD ausgearbeitet.

### Phase 2 – Logik

- [ ] …

Tests:
- [ ] Unit: …

### Phase 3 – Oberfläche

- [ ] …

Tests:
- [ ] E2E: …

## Offen

- [ ] Prüfung auf echten Geräten (iPad, iPhone): Layout, Offline, Homescreen

## Risiken

- …

## Nach dem Release

Änderungswünsche nach der ersten Auslieferung kommen hierher (abgehakt, wenn erledigt) und, wo sich das Verhalten
ändert, in die PRD.
