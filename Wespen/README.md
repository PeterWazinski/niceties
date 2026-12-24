# 6 Wespen sind zu viel

Kartenspiel gegen drei Bots: Alle wählen gleichzeitig eine Karte, die Karten wandern an vier Reihen. Wer die
sechste Karte an eine Reihe legt, nimmt die Reihe und kassiert Stiche. Die wenigsten Stiche gewinnen.

**Stand:** spielbare Vorschau mit einfachen Bots; Animationen, Einstellungen, Speichern und Hilfe folgen.

Läuft im Browser und nach dem ersten Laden offline; auf iPad und iPhone über „Teilen → Zum Home-Bildschirm“
als App installierbar. Keine Werbung, kein Tracking.

## Entwicklung

```
npm install
npm test                 # Unit-Tests
npm run typecheck        # JSDoc-Typprüfung
npx playwright test --project=desktop
node tests/e2e/server.js # lokaler Server, z. B. http://localhost:4180/
```

Volle Tests auf GitHub Actions bei jedem Push. Anforderungen und Plan: [design/wespen-prd.md](design/wespen-prd.md),
[design/implementation.md](design/implementation.md).

Entwickelt mit Unterstützung von Claude (Anthropic).
