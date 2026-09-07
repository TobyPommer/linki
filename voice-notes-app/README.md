# Voice Notes (MVP)

Anonyme Sprachnachrichten-App: aufnehmen (max. 3 Minuten), automatisch transkribieren,
nach Kategorie/Inhalt filtern, oder per Sprachfrage passende Nachrichten anderer finden
(semantische Suche über Embeddings).

Eigenständiges Next.js-Projekt innerhalb des `linki`-Repos (eigenes `package.json`,
beeinflusst die bestehende SDR-App nicht).

## Funktionsumfang (MVP)

- **Aufnehmen**: Browser-Mikrofon, harte Grenze bei 3 Minuten (Auto-Stopp).
- **Kategorien**: "Sucht Hilfe zu einem Thema", "Möchte etwas loswerden",
  "Spricht ein Problem an" (optional mit Markierung "hat bereits eine Lösung").
- **Transkription**: OpenAI Whisper (`whisper-1`).
- **Moderation**: Automatischer Check des Transkripts über die OpenAI Moderation API vor
  Veröffentlichung; verstoßende Inhalte werden nicht öffentlich sichtbar.
- **Melden**: Jede Nachricht kann gemeldet werden; ab 3 Meldungen wird sie automatisch aus
  dem öffentlichen Feed genommen (Status `under_review`).
- **Filter/Suche**: Textsuche über Transkript + Tags, Filter nach Kategorie.
- **Sprachsuche**: Nutzer spricht eine Frage/ein Thema ein, die Anfrage wird transkribiert,
  als Embedding kodiert und per Cosine-Similarity gegen alle veröffentlichten Nachrichten
  verglichen. Die ähnlichsten Treffer werden angezeigt und können abgespielt werden.

## Setup

```bash
cd voice-notes-app
cp .env.example .env.local   # OPENAI_API_KEY eintragen
npm install
npm run dev
```

App läuft auf `http://localhost:3000`. Audiodateien und SQLite-DB liegen unter
`./data` (nicht versioniert).

## Bekannte Grenzen (bewusst für MVP so gelassen)

- Verarbeitung (Transkription/Moderation/Embedding) läuft synchron beim Upload. Bei sehr
  vielen gleichzeitigen Uploads oder sehr langen Aufnahmen sollte das in eine Job-Queue
  ausgelagert werden.
- Ähnlichkeitssuche vergleicht aktuell alle veröffentlichten Embeddings in-memory
  (ausreichend bis niedrige Tausender-Größenordnung; für mehr braucht es eine Vektor-DB).
- Kein Login/Auth — Nachrichten sind bewusst anonym. Es gibt keinen Persistenz-Schutz vor
  Spam über einfaches Melden hinaus (kein Rate-Limiting pro IP).
- Moderation deckt nur den transkribierten Text ab, nicht die Rohaudiodatei selbst.
