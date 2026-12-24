# __TITLE__

Kurze Beschreibung für Spielerinnen und Spieler: worum es geht, wie man spielt.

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

Volle Tests auf GitHub Actions bei jedem Push. Anforderungen und Plan: [design/PRD.md](design/PRD.md),
[design/implementation.md](design/implementation.md).

Entwickelt mit Unterstützung von Claude (Anthropic).
