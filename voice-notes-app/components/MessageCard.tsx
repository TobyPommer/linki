import { useState } from "react";
import CategoryBadge from "./CategoryBadge";
import type { Category } from "@/lib/types";

export interface MessageCardData {
  id: string;
  category: Category;
  transcript: string | null;
  tags: string[];
  hasSolution: boolean;
  durationSec: number;
  createdAt: string;
  score?: number;
}

export default function MessageCard({ message }: { message: MessageCardData }) {
  const [reported, setReported] = useState(false);

  async function report() {
    await fetch(`/api/messages/${message.id}/report`, { method: "POST" });
    setReported(true);
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <CategoryBadge category={message.category} />
          {message.category === "problem" && message.hasSolution && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/20 px-2 py-0.5 text-xs text-emerald-300">
              hat eine Lösung
            </span>
          )}
          {typeof message.score === "number" && (
            <span className="text-xs text-white/50">
              {Math.round(message.score * 100)}% Treffer
            </span>
          )}
        </div>
        <span className="text-xs text-white/40">
          {Math.round(message.durationSec)}s
        </span>
      </div>

      <audio controls src={`/api/messages/${message.id}/audio`} className="w-full" />

      {message.transcript && (
        <p className="text-sm text-white/80 line-clamp-4">{message.transcript}</p>
      )}

      {message.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {message.tags.map((tag) => (
            <span
              key={tag}
              className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white/60"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={report}
        disabled={reported}
        className="text-xs text-white/40 hover:text-red-400 disabled:text-white/20"
      >
        {reported ? "Gemeldet" : "Melden"}
      </button>
    </div>
  );
}
