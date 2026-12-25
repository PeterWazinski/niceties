# Spielregeln

<!-- Quelle für js/rules-text.js, erzeugt mit `npm run build:rules`. Aufbau wie rules-en.md.
     ```cards: Karten nebeneinander. ```example: Reihen vorher, gespielte Karten (bei „zu niedrig“ mit gewählter Reihe),
     Reihen nachher; ein Unit-Test rechnet jedes Beispiel mit den Regeln des Spiels nach. -->

## Worum es geht

Du spielst gegen drei Bots. Alle legen Karten an vier gemeinsame Reihen. Jede Reihe hat nur Platz für fünf Karten: Wer die
**sechste** legt, muss die ganze Reihe nehmen. Jede Wespe darauf ist ein Stich, und Stiche will niemand haben. Wer am Ende die
**wenigsten Stiche** hat, gewinnt.

## Die Karten

Es gibt 104 Karten mit den Zahlen 1 bis 104, jede genau einmal. Die Wespen auf der Karte sind ihre Stiche:

- **1 Wespe:** die meisten Karten
- **2 Wespen:** Zahlen mit einer 5 am Ende
- **3 Wespen:** volle Zehner
- **5 Wespen:** zwei gleiche Ziffern, also 11, 22, 33 und so weiter
- **7 Wespen:** nur die 55

```cards
3 15 20 44 55
```

Wohin eine Karte kommt, entscheidet allein ihre Zahl. Die Wespen zählen erst, wenn jemand die Reihe nehmen muss.

## Eine Runde

Jeder bekommt zehn Karten, vier weitere eröffnen die Reihen. Dann laufen zehn Runden immer gleich ab:

1. Alle wählen **gleichzeitig und verdeckt** eine Karte.
2. Die Karten werden gemeinsam aufgedeckt.
3. Sie werden nacheinander angelegt, die **niedrigste zuerst**.

## Wohin eine Karte kommt

In einer Reihe werden die Zahlen immer größer. Deine Karte kommt deshalb an eine Reihe, die mit einer kleineren Zahl endet.
Passen mehrere, ist es die mit dem **kleinsten Abstand** zu deiner Karte. Du kannst dir die Reihe also nicht aussuchen.

```example
20 | 38 | 47 | 71
play: 39 48 70 72
20 | 38 39 | 47 48 70 | 71 72
```

Die 70 kommt an die dritte Reihe: Dort liegt inzwischen die 48, und näher ist keine andere Reihe.

## Die sechste Karte

Hat die passende Reihe schon fünf Karten, nimmst du alle fünf in dein **Nest**. Deine Karte beginnt die Reihe neu.

```example
8 9 13 16 20 | 38 | 47 | 71
play: 24
24 | 38 | 47 | 71
```

Die 24 wäre die sechste Karte der ersten Reihe. Das kostet 7 Stiche.

Eine Reihe kann sich auch erst **während der Runde** füllen:

```example
12 | 30 | 44 45 46 47 | 71
play: 50 52
12 | 30 | 52 | 71
```

Die 50 wird zuerst angelegt und ist die fünfte Karte. Wer die 52 gespielt hat, muss die Reihe nehmen: 12 Stiche.

## Zu niedrig

Ist deine Karte kleiner als alle vier Endkarten, passt sie nirgends. Dann **wählst du eine Reihe**, nimmst ihre Karten und
beginnst sie mit deiner Karte neu. Meist ist die Reihe mit den wenigsten Stichen die beste.

```example
20 | 38 | 47 | 71
play: 6 9, row 2
20 | 6 9 | 47 | 71
```

Zur 6 wird hier die zweite Reihe gewählt, das kostet einen Stich. Die 9 passt danach an die 6.

## Wertung und Ende

Nach zehn Runden ist ein Durchgang vorbei. Die Stiche in deinem Nest kommen zu deinem Stand, dann wird neu ausgeteilt. Was noch in
den Reihen liegt, zählt für niemanden.

Hat nach einem Durchgang jemand **66 oder mehr Stiche**, ist das Spiel zu Ende. Es gewinnt, wer am wenigsten hat; bei Gleichstand
gewinnen mehrere.

## Auf dem Bildschirm

- **Karte spielen:** einmal antippen. Zurücknehmen geht nicht.
- **Nummern 1 bis 4:** die Reihenfolge, in der die Karten angelegt werden.
- **Nest und Stand:** Nest sind die Stiche im laufenden Durchgang, Stand die aus den Durchgängen davor.
- **Gelbe Reihe:** Sie ist voll, die nächste Karte nimmt sie.
- **Stichzähler:** Auf Wunsch zeigt eine Wabe neben jeder Reihe, wie viele Stiche sie kostet. Du schaltest ihn in den Einstellungen ein.
- **Zu langsam?** Ein Tipp auf die Reihen überspringt den Rest der Runde. Deine Karten sind so lange gesperrt.
- **Alle Durchgänge:** Ein Tipp auf die Rundenanzeige oben zeigt den ganzen Spielstand.

## Drei Tipps

- Eine Karte knapp über einer Endkarte ist meist sicher, solange in der Reihe noch Platz ist.
- Ein großer Abstand ist riskant: Andere Karten können dazwischen kommen und die Reihe füllen.
- Eine sehr niedrige Karte kann sich lohnen, wenn gerade eine Reihe mit nur einem Stich daliegt.
