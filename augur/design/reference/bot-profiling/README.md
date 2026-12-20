# Messungen an den Bot-Profilen (Vorstudien, 2026-12-20)

Aufgehoben, um Stile, Varianten oder weitere Stufen später ausbauen zu können. Alle Läufe: 15 Runden,
Stufe Fortgeschritten in der ersten Fassung (500 Rollouts, simulierte Ansage), Spalten wie in `tools/eval/game.js`. Die Stichproben sind klein
und zeigen Tendenzen, keine gesicherten Unterschiede (Ausnahme: der Verfahrensvergleich H8).

| Datei | Was | Ergebnis |
|---|---|---|
| `pilot-variants.csv` | Varianten A–D gegeneinander, 80 Partien, vor der Ansage-Korrektur | Punkte A 248, B 222, C 243, D 283; getroffen A 56 %, B 58 %, C 60 %, D 65 % |
| `h8-intermediate.csv.gz` | Verfahrensvergleich A–D, 1000 Partien, mit Ansage-Korrektur | Punkte A 240, B 262, C 268, D 294; Siege 19 / 26 / 26 / 35 % |
| `bid-method.csv` | Variante B, Ansage heuristisch gegen simuliert, 160 Partien | je 252 Punkte; getroffen 57 % / 62 %, mittlere Ansage 2,04 / 1,74 |
| `bid-bias-03.csv` | simulierte Ansage mit `bias` 0,3 („beginner“-Zeilen) gegen 0, 160 Partien | 270 / 252 Punkte |
| `bid-bias-07.csv` | dasselbe mit `bias` 0,7 | 270 / 248 Punkte |

In den drei Ansage-Läufen sind die Zeilen mit `level = beginner` die veränderte Variante, nicht die
Stufe Anfänger. Folge: `SIMULATE_BIAS = 0.5` in `js/bots/profiles.js`.

Die Vergleichswerte der Python-Bots stehen in [../python-bot-baseline.md](../python-bot-baseline.md).

Stufenvergleich (15 Runden, Spalten wie oben, Sitze rotiert):

| Datei | Was | Ergebnis |
|---|---|---|
| `h1-levels-first-intermediate.csv.gz` | Anfänger, Fortgeschritten (alt), Experte, Fortgeschritten (alt), 1000 Partien | Punkte 20 / 301 / 319 / 299: Fortgeschritten und Experte zu nah |
| `h3-beginner-first-intermediate.csv.gz` | Anfänger gegen drei alte Fortgeschrittene, 600 Partien | Anfänger 27, die anderen je 300 |
| `h1-levels.csv.gz` | gleiche Besetzung mit der **neuen** Stufe Fortgeschritten (20 Rollouts), 400 Partien | Punkte 72 / 189 / 310 / 192 |
| `h3-beginner.csv.gz` | Anfänger gegen drei neue Fortgeschrittene, 600 Partien | Anfänger 103, Siegquote 10,3 % |
