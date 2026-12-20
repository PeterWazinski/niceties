# Augur

Stichspiel mit Vorhersage für den Browser: du gegen drei Bots. Vor jeder Runde sagt jeder an, wie viele
Stiche er gewinnt; nur wer genau trifft, bekommt Pluspunkte. Die Regeln stehen in
[design/spielregeln.md](design/spielregeln.md).

Das Spiel ist spielbar und läuft nach dem ersten Laden auch offline (auf dem iPad: „Zum Home-Bildschirm“),
ist aber noch in Arbeit; den Stand zeigt [design/implementation.md](design/implementation.md).

**Spielen:** <https://peterwazinski.github.io/niceties/augur/>

## Lokal starten

```
node tests/e2e/server.js      # http://localhost:4175/
```

Spielen: Karte antippen; ↺ Stichübersicht, ? Regeln (Taste H), ⚙ Einstellungen (Taste S), neues Spiel mit
Taste N.

## Tests

```
npm install
npx playwright install
npm test                      # Unit-Tests
npm run typecheck             # JSDoc-Typprüfung
npm run test:e2e              # Playwright, alle Projekte
```

## Credits

Spielkarten von Adrian Kennard („RevK“), <https://www.me.uk/cards/> (CC0). Zauberer, Narren und
Kartenrückseite sind eigene Zeichnungen. Einzelheiten: [assets/LICENSES.md](assets/LICENSES.md).

## Mitwirkende

Entwickelt von Peter Wazinski mit Unterstützung von Claude (Anthropic).
