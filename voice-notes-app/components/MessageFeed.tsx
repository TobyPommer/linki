import { useEffect, useState } from "react";
import MessageCard, { type MessageCardData } from "./MessageCard";
import { CATEGORY_LABELS, type Category } from "@/lib/types";

export interface MessageFeedHandle {
  refresh: () => void;
}

export default function MessageFeed({ reloadKey }: { reloadKey: number }) {
  const [messages, setMessages] = useState<MessageCardData[]>([]);
  const [category, setCategory] = useState<Category | "">("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (q) params.set("q", q);

    setLoading(true);
    fetch(`/api/messages?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setMessages(data.messages ?? []))
      .finally(() => setLoading(false));
  }, [category, q, reloadKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategory("")}
          className={`rounded-full border px-3 py-1 text-sm ${
            category === ""
              ? "border-white bg-white text-black"
              : "border-white/20 text-white/70"
          }`}
        >
          Alle
        </button>
        {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key)}
            className={`rounded-full border px-3 py-1 text-sm ${
              category === key
                ? "border-white bg-white text-black"
                : "border-white/20 text-white/70"
            }`}
          >
            {CATEGORY_LABELS[key]}
          </button>
        ))}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Im Transkript suchen…"
          className="ml-auto rounded-lg border border-white/20 bg-transparent px-3 py-1 text-sm outline-none focus:border-white/50"
        />
      </div>

      {loading && <p className="text-sm text-white/50">Lädt…</p>}
      {!loading && messages.length === 0 && (
        <p className="text-sm text-white/50">Noch keine Nachrichten gefunden.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {messages.map((message) => (
          <MessageCard key={message.id} message={message} />
        ))}
      </div>
    </div>
  );
}
