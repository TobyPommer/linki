# PodFlow – Gesten-Mockup

Klickbarer (bzw. *wischbarer*) Prototyp nach dem Whiteboard
„Podify / PodFlow / Flow.com / Wave.com – Die Geschichten der Welt!“.

**Starten:** `index.html` im Browser öffnen (Handy: Vollbild, Desktop: Geräterahmen).
Kein Build, keine Abhängigkeiten.

## Struktur (1:1 vom Whiteboard)

```
Backend: Cloud | LLM | Security
└─ Features
   ├─ Call       → Call/Konferenz · Transkription · Analyse
   ├─ Video      → Video-Call · Transkription · Analyse
   ├─ Studio     → Sounds · Cuts · VoiceOver · Shorts · Translation
   ├─ Community  → Themes · Peers · Friends · Colleagues   ┐
   ├─ Diary      → Personal · For Family · For Journaling  ├ verbunden
   └─ Therapy    → Democratized Therapy · Peer-Therapie-Peer ┘
POSTING (Querschnitts-Ebene, von überall erreichbar)
```

Jede Detail-Ebene hat zwei Modi: **Produzieren** (Aufnahme, KI-Bearbeitung, Entwurf)
und **Konsumieren** (Abspielen, KI-Zusammenfassung, Merken). Das ist „Production and
consumption on the go“.

## Bedienkonzept: ein Daumen, keine Klicks

Es gibt keine Buttons, Tabs, Hamburger-Menüs oder Taps. Jede Ebene ist eine
**Dreh-Liste**, deren Fokus auf Daumenhöhe (60 % der Bildschirmhöhe, rechts) liegt.

| Geste | Bewegung | Wirkung |
|---|---|---|
| **Bogen** | vom rechten Rand nach innen wischen, Finger auf dem Bogen zum Feature gleiten, loslassen | Sprung direkt in jedes Feature (Marking-Menu) |
| **Dial** | vertikal gleiten | Fokus durch die Einträge drehen (mit Haptik) |
| **Flick ←** | kurz nach links schnippen | öffnen / ausführen |
| **Flick →** | kurz nach rechts schnippen | zurück |
| **Kreis ◯** | Kreis zeichnen | **Posten** (im Posting-Dialog: veröffentlichen) |
| **Halten** | ca. 0,45 s still halten | Sprache (Push-to-Talk), loslassen = ausführen |
| **Von unten ↑** | vom unteren Rand nach oben | Produzieren ⇄ Konsumieren |

Linkshänder: Im Design-Panel „Hand: Links“ wählen, dann wird alles gespiegelt.

## Sprachsteuerung (Deutsch, Web Speech API)

- **Push-to-Talk:** Daumen halten.
- **Wachwort:** Im Design-Panel oder per Sprache „Wachwort an“. Die App hört dann dauerhaft zu und
  führt nur Sätze mit „Flow …“ aus.
- Beispiele: „Flow, öffne Studio Shorts“, „Aufnahme starten“, „posten an Freunde“,
  „zurück“, „Tagebuch“, „Therapie Peer“, „konsumieren“, „abspielen“, „weiter“, „Hilfe“, „Design“, „Stopp“.
- Alle Sprach-Aliase stehen in `config.js` (`voice: [...]`) und lassen sich dort ohne Codeänderung erweitern.
- Wenn der Browser keine Spracherkennung hat (z. B. Firefox, manche WebViews), erscheint ein Eingabefeld als Fallback.

Hinweis: Spracherkennung braucht Mikrofonfreigabe und läuft zuverlässig in Chrome/Edge
(Android, Desktop) und Safari (iOS 14.5+). Für die Produktion lohnt sich eine eigene STT-Pipeline
(z. B. Whisper o. Ä. im Backend „LLM“).

## Visuell bearbeiten

| Was | Wo |
|---|---|
| Farben, Schrift, Radien, Bewegung, Gesten-Geometrie | `tokens.css` (Design-Tokens, CSS-Variablen) |
| Features, Unterfunktionen, Aktionen, Posting-Ziele, Sprachbefehle, Markenname | `config.js` |
| Layout der Komponenten | `styles.css` (nutzt nur Tokens) |
| Gesten- & Sprachlogik | `app.js` |

**Live-Editor:** Taste **D** oder Sprache „Design“. Damit lassen sich Akzentfarbe, Modusfarben,
Radius, Schriftgröße, Bogenradius, Listenabstand, Händigkeit und Wachwort ändern. Die Werte werden
lokal gespeichert, „CSS exportieren“ liefert den `:root`-Block zum Zurückkopieren in `tokens.css`.

Die Tokens folgen der Namenslogik, die sich 1:1 in Figma Variables / Tokens Studio übertragen lässt.

## Desktop-Test ohne Touch

Maus-Ziehen funktioniert wie der Daumen. Zusätzlich: ↑/↓ Dial · ← öffnen · → zurück · `p` posten ·
`m` Modus · `v` Sprachbefehl tippen · `d` Design-Panel.

## Bewusst offen (Mockup-Grenzen)

- Inhalte, Aufnahme und Wiedergabe sind simuliert (kein echtes Audio/Video, kein Backend).
- Die Gestenschwellen (`G` in `app.js`) sind Startwerte und sollten auf echten Geräten getestet und justiert werden.
- Systemgesten: Unter iOS/Android kann der untere Rand mit der Home-Geste kollidieren. In einer nativen App
  sollte „Von unten ↑“ etwas über dem Rand ansetzen (Wert `bottomZone`).
