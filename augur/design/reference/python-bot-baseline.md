# Bot-Vergleichswerte der Python-App

Erzeugt mit [run_baseline.py](../../tools/reference/run_baseline.py) (parallele Fassung von
`evaluate_bots.py --round-robin --games 100 --rounds 15`), Wizard `181a341`.

- Rechner: Intel64 Family 6 Model 189 Stepping 1, GenuineIntel, 8 Kerne, 6 Prozesse, Python 3.13.17
- Zeitbudget: Schnellmodus, 10 ms und höchstens 100 Rollouts je Zug; die Ergebnisse hängen vom Rechner ab.
- Umfang: 126 Besetzungen, 12600 Spiele, Laufzeit 2.3 h.

| Profil | Siegquote | Ø Punkte | Ø Streuung | Ø Platz | Ø Ansage je Runde |
|---|---|---|---|---|---|
| advanced | 36.2 % | 155.5 | 104.8 | 2.15 | 2.07 |
| intermediate | 34.5 % | 151.5 | 104.7 | 2.17 | 2.04 |
| expert | 34.2 % | 151.0 | 105.1 | 2.19 | 2.10 |
| beginner | 22.2 % | 93.6 | 97.7 | 2.56 | 1.62 |
| cautious | 19.4 % | 92.7 | 96.3 | 2.63 | 1.35 |
| aggressive | 12.5 % | 33.5 | 114.6 | 3.04 | 2.92 |

Werte sind Mittel über alle Besetzungen, in denen das Profil vorkommt. Einschränkungen dieses Werkzeugs:

- Kommt ein Profil in einer Besetzung mehrfach vor, teilen sich die Plätze eine Statistik.
- Es spielt ohne die Geberregel und ohne „letzte Runde ohne Trumpf“ (bei 15 Runden sind alle Karten
  ausgeteilt, daher ohne Trumpf).
- Die Suche läuft erst ab Runde 3.
