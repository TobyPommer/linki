import { useMemo, useState } from "react";
import { useRecorder } from "@/lib/useRecorder";
import { CATEGORY_LABELS, type Category } from "@/lib/types";

const MAX_SECONDS = 180;

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Recorder({ onPublished }: { onPublished: () => void }) {
  const { isRecording, seconds, audioBlob, error, start, stop, reset } =
    useRecorder(MAX_SECONDS);
  const [category, setCategory] = useState<Category>("help");
  const [hasSolution, setHasSolution] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  const audioUrl = useMemo(
    () => (audioBlob ? URL.createObjectURL(audioBlob) : null),
    [audioBlob]
  );

  async function submit() {
    if (!audioBlob) return;
    setSubmitting(true);
    setSubmitError(null);
    setBlocked(false);

    const params = new URLSearchParams({
      category,
      durationSec: String(seconds || 1),
      hasSolution: String(hasSolution),
    });

    try {
      const res = await fetch(`/api/messages/upload?${params.toString()}`, {
        method: "POST",
        headers: { "Content-Type": "audio/webm" },
        body: audioBlob,
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "Upload fehlgeschlagen");
        return;
      }
      if (data.message?.status === "blocked") {
        setBlocked(true);
        return;
      }
      reset();
      setHasSolution(false);
      onPublished();
    } catch {
      setSubmitError("Upload fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-3">
      <h2 className="text-lg font-semibold">Neue Sprachnachricht (max. 3 Minuten)</h2>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              category === key
                ? "border-white bg-white text-black"
                : "border-white/20 text-white/70 hover:border-white/40"
            }`}
          >
            {CATEGORY_LABELS[key]}
          </button>
        ))}
      </div>

      {category === "problem" && (
        <label className="flex items-center gap-2 text-sm text-white/80">
          <input
            type="checkbox"
            checked={hasSolution}
            onChange={(e) => setHasSolution(e.target.checked)}
          />
          Ich habe bereits eine (kleine) Lösung dafür gefunden
        </label>
      )}

      <div className="flex items-center gap-3">
        {!isRecording && !audioBlob && (
          <button
            type="button"
            onClick={start}
            className="rounded-lg bg-red-600 px-4 py-2 font-medium hover:bg-red-500"
          >
            ● Aufnahme starten
          </button>
        )}
        {isRecording && (
          <button
            type="button"
            onClick={stop}
            className="rounded-lg bg-white px-4 py-2 font-medium text-black"
          >
            ■ Stopp ({formatTime(seconds)} / {formatTime(MAX_SECONDS)})
          </button>
        )}
        {!isRecording && audioBlob && (
          <>
            <audio controls src={audioUrl ?? undefined} className="max-w-full" />
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-white/20 px-3 py-2 text-sm"
            >
              Verwerfen
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-4 py-2 font-medium hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting ? "Wird verarbeitet…" : "Veröffentlichen"}
            </button>
          </>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {submitError && <p className="text-sm text-red-400">{submitError}</p>}
      {blocked && (
        <p className="text-sm text-amber-400">
          Diese Aufnahme wurde aufgrund unserer Richtlinien nicht veröffentlicht.
        </p>
      )}
    </div>
  );
}
