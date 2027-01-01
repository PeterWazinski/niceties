# Augur

Stichspiel mit Vorhersage für den Browser: du gegen drei Bots. Vor jeder Runde sagt jeder an, wie viele
Stiche er gewinnt; nur wer genau trifft, bekommt Pluspunkte. Die Regeln stehen in
[design/spielregeln.md](design/spielregeln.md).

**Release 1.2** (Januar 2027). Läuft auf iPad und iPhone (quer und hoch) sowie im Desktop-Browser, nach dem
ersten Laden auch offline. Auf iPad und iPhone in Safari „Teilen → Zum Home-Bildschirm“ wählen, dann startet
Augur wie eine App. Zwei Farbthemen (Navy, Dunkelgrün), Deutsch und Englisch, drei Gegnerstärken und einstellbare
Hausregeln.

**Spielen:** <https://peterwazinski.github.io/niceties/augur/>

## Lokal starten

```
node tests/e2e/server.js      # http://localhost:4175/
```

Spielen: Karte antippen; ↺ Stichübersicht, ? Regeln (Taste H), ⚙ Einstellungen (Taste S), Karte mit Plus
neues Spiel (Taste N).

## Tests

```
npm install
npx playwright install
npm test                      # Unit-Tests
npm run typecheck             # JSDoc-Typprüfung
npm run test:e2e              # Playwright, alle Projekte
```

Die volle Testsuite läuft bei jedem Push auf GitHub Actions; Ablauf in [CLAUDE.md](CLAUDE.md).

## Credits

Spielkarten von Adrian Kennard („RevK“), <https://www.me.uk/cards/> (CC0). Zauberer, Narren und
Kartenrückseite, Bussard und Federn sind eigene Zeichnungen. Schrift Cormorant SC (Catharsis Fonts, SIL Open
Font License). Einzelheiten: [assets/LICENSES.md](assets/LICENSES.md).

## Mitwirkende

Entwickelt von Peter Wazinski mit Unterstützung von Claude (Anthropic).
