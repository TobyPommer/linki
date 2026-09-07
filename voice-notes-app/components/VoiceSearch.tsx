import { useEffect, useState } from "react";
import { useRecorder } from "@/lib/useRecorder";
import MessageCard, { type MessageCardData } from "./MessageCard";

const MAX_SECONDS = 30;

export default function VoiceSearch() {
  const { isRecording, seconds, audioBlob, error, start, stop, reset } =
    useRecorder(MAX_SECONDS);
  const [searching, setSearching] = useState(false);
  const [queryText, setQueryText] = useState<string | null>(null);
  const [results, setResults] = useState<MessageCardData[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (!audioBlob) return;

    let cancelled = false;
    setSearching(true);
    setSearchError(null);

    fetch("/api/search/voice", {
      method: "POST",
      headers: { "Content-Type": "audio/webm" },
      body: audioBlob,
    })
      .then(async (res) => {
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setSearchError(data.error ?? "Suche fehlgeschlagen");
          return;
        }
        setQueryText(data.queryText);
        setResults(data.results ?? []);
      })
      .catch(() => {
        if (!cancelled) setSearchError("Suche fehlgeschlagen. Bitte erneut versuchen.");
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [audioBlob]);

  function resetAll() {
    reset();
    setQueryText(null);
    setResults([]);
    setSearchError(null);
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
      <h2 className="text-lg font-semibold">
        Sprich rein: was suchst du, oder was beschäftigt dich?
      </h2>
      <p className="text-sm text-white/50">
        Wir finden passende Sprachnachrichten anderer zu deinem Thema.
      </p>

      <div className="flex items-center gap-3">
        {!isRecording && !audioBlob && (
          <button
            type="button"
            onClick={start}
            className="rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500"
          >
            ● Frage aufnehmen
          </button>
        )}
        {isRecording && (
          <button
            type="button"
            onClick={stop}
            className="rounded-lg bg-white px-4 py-2 font-medium text-black"
          >
            ■ Stopp ({seconds}s / {MAX_SECONDS}s)
          </button>
        )}
        {!isRecording && audioBlob && (
          <button
            type="button"
            onClick={resetAll}
            className="rounded-lg border border-white/20 px-3 py-2 text-sm"
          >
            Neue Suche
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {searchError && <p className="text-sm text-red-400">{searchError}</p>}
      {searching && <p className="text-sm text-white/50">Suche läuft…</p>}

      {queryText !== null && !searching && (
        <div className="space-y-3">
          <p className="text-sm text-white/60">
            Du hast gesagt: <span className="italic">&ldquo;{queryText}&rdquo;</span>
          </p>
          {results.length === 0 ? (
            <p className="text-sm text-white/50">
              Keine passenden Nachrichten gefunden.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {results.map((message) => (
                <MessageCard key={message.id} message={message} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
