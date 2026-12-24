# __TITLE__ – Product Requirements Document

Stand: **Entwurf 1** · JJJJ-MM-TT

Dieses Dokument beschreibt den **aktuellen Soll-Stand** und die geplante Weiterentwicklung, ohne
Entscheidungsgeschichte (die steht in Git). Umsetzung: [implementation.md](implementation.md).

## 1. Ziele und Nicht-Ziele

**Ziele**

- …

**Nicht-Ziele**

- Kein Server, keine Konten; keine Werbung, kein Tracking, keine Netzwerkanfragen nach dem ersten Laden.

## 2. Nutzer und Plattformen

| Punkt | Festlegung |
|---|---|
| Nutzer | … |
| Geräte | iPad quer/hoch, iPhone, Desktop-Browser |
| Eingabe | Touch zuerst; Maus; Tastenkürzel am Desktop |
| Netz | nur beim ersten Laden |

## 3. Spielregeln bzw. Funktionen

### 3.1 Überblick

### 3.2 Einstellungen

| Einstellung | Werte | Voreinstellung |
|---|---|---|
| Farbthema | Navy / Dunkelgrün | Navy |
| Sprache | Deutsch / English | Gerätesprache |

## 4. Bedienoberfläche

### 4.1 Elemente

### 4.2 Layout

| Layout | Bedingung | Aufbau |
|---|---|---|
| Querformat | Standard | … |
| Hochformat | … | … |

### 4.3 Farbthemen

### 4.4 Sprache

Alle Texte in `js/i18n.js` (de/en), Startsprache = Gerätesprache.

## 5. Persistenz

Einstellungen (und ggf. der Spielstand) in `localStorage`, Präfix `__SLUG__.`; funktioniert auch ohne.

## 6. Technische Anforderungen

- ES-Module, JSDoc + `tsc --noEmit` (`checkJs`, `strict`), kein Framework, kein Build-Schritt.
- Logik ohne DOM; Zufall geseedet (`?seed=`).
- PWA: Manifest, Icons, Service Worker mit Precache und `VERSION`.
- Tests: Unit (`node --test`), E2E (Playwright: iPhone, iPhone quer, iPad hoch/quer in WebKit; Desktop in
  Chromium), volle Suite auf GitHub Actions.
- Hosting: GitHub Pages.

## 7. Herkunft und Lizenzen

Fremde Ressourcen nur mit Lizenz, die Bearbeitung und Weitergabe erlaubt; Liste in `assets/LICENSES.md` und in
der App unter „Credits“.

## 8. Weiterentwicklung

- …

## 9. Akzeptanzkriterien

- Läuft offline nach dem ersten Laden, auf iPad und Desktop.
- …

## 10. Offene Fragen

| Nr. | Frage | Vorschlag |
|---|---|---|
| F1 | … | … |

Beantwortete Fragen werden in die Abschnitte oben eingearbeitet und hier gelöscht.
