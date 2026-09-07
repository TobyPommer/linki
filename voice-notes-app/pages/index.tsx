import { useState } from "react";
import Recorder from "@/components/Recorder";
import VoiceSearch from "@/components/VoiceSearch";
import MessageFeed from "@/components/MessageFeed";

export default function Home() {
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <header>
        <h1 className="text-2xl font-bold">Sprachnachrichten</h1>
        <p className="text-white/60">
          Nimm eine Sprachnachricht auf (max. 3 Minuten) oder sprich rein, um passende
          Nachrichten von anderen zu finden.
        </p>
      </header>

      <VoiceSearch />

      <Recorder onPublished={() => setReloadKey((k) => k + 1)} />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Alle Nachrichten</h2>
        <MessageFeed reloadKey={reloadKey} />
      </section>
    </main>
  );
}
