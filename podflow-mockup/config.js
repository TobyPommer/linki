/* =====================================================================
   PodFlow – Inhalts- & Strukturkonfiguration
   ---------------------------------------------------------------------
   Bildet das Whiteboard 1:1 ab. Neue Features / Unterfunktionen /
   Sprach-Aliase werden NUR hier gepflegt – die Oberfläche baut sich
   daraus automatisch auf.
   ===================================================================== */
window.PODFLOW_CONFIG = {
  brand: {
    name: "PodFlow",
    alternatives: ["Podify", "Flow.com", "Wave.com"],
    claim: "Die Geschichten der Welt!",
  },

  /* Backend-Säulen (Whiteboard: Cloud | LLM | Security) */
  backend: ["Cloud", "LLM", "Security"],

  /* Feature-Bäume. `color` verweist auf ein Token aus tokens.css.
     `link` = Querverbindung laut Whiteboard (Community ↔ Diary ↔ Therapy) */
  features: [
    {
      id: "call", label: "Call", color: "--f-call", icon: "◉",
      voice: ["call", "anruf", "telefon", "konferenz"],
      subs: [
        { id: "conference",    label: "Call / Konferenz", voice: ["konferenz", "anrufen", "call starten"] },
        { id: "transcription", label: "Transkription",    voice: ["transkription", "transkribieren", "mitschrift"] },
        { id: "analysis",      label: "Analyse",          voice: ["analyse", "analysieren", "auswertung"] },
      ],
    },
    {
      id: "video", label: "Video", color: "--f-video", icon: "▶",
      voice: ["video", "kamera"],
      subs: [
        { id: "videocall",     label: "Video-Call",    voice: ["video call", "videoanruf"] },
        { id: "transcription", label: "Transkription", voice: ["transkription", "untertitel"] },
        { id: "analysis",      label: "Analyse",       voice: ["analyse", "auswertung"] },
      ],
    },
    {
      id: "studio", label: "Studio", color: "--f-studio", icon: "✦",
      voice: ["studio", "schnitt", "bearbeiten"],
      subs: [
        { id: "sounds",      label: "Sounds",      voice: ["sounds", "sound", "musik"] },
        { id: "cuts",        label: "Cuts",        voice: ["cuts", "schneiden", "schnitt"] },
        { id: "voiceover",   label: "VoiceOver",   voice: ["voiceover", "voice over", "sprecher"] },
        { id: "shorts",      label: "Shorts",      voice: ["shorts", "kurzvideo", "clip"] },
        { id: "translation", label: "Translation", voice: ["übersetzung", "übersetzen", "translation"] },
      ],
    },
    {
      id: "community", label: "Community", color: "--f-community", icon: "⬡",
      voice: ["community", "gemeinschaft"], link: ["diary", "therapy"],
      subs: [
        { id: "themes",     label: "Themes",     voice: ["themen", "themes"] },
        { id: "peers",      label: "Peers",      voice: ["peers"] },
        { id: "friends",    label: "Friends",    voice: ["freunde", "friends"] },
        { id: "colleagues", label: "Colleagues", voice: ["kollegen", "colleagues"] },
      ],
    },
    {
      id: "diary", label: "Diary", color: "--f-diary", icon: "❋",
      voice: ["tagebuch", "diary"], link: ["community", "therapy"],
      subs: [
        { id: "personal",   label: "Personal",       voice: ["persönlich", "personal", "privat"] },
        { id: "family",     label: "For Family",     voice: ["familie", "family"] },
        { id: "journaling", label: "For Journaling", voice: ["journal", "journaling"] },
      ],
    },
    {
      id: "therapy", label: "Therapy", color: "--f-therapy", icon: "♡",
      voice: ["therapie", "therapy"], link: ["community", "diary"],
      subs: [
        { id: "democratized", label: "Democratized Therapy", voice: ["demokratisiert", "democratized"] },
        { id: "peer2peer",    label: "Peer · Therapie · Peer", voice: ["peer therapie", "peer to peer", "peer"] },
      ],
    },
  ],

  /* Aktionen auf Detail-Ebene – abhängig vom Modus
     (Produktion vs. Konsum "on the go"). */
  actions: {
    produce: [
      { id: "record",  label: "Aufnahme starten",  voice: ["aufnahme", "aufnehmen", "starten", "start"] },
      { id: "ai",      label: "KI-Bearbeitung",    voice: ["ki", "bearbeiten", "verbessern"] },
      { id: "draft",   label: "Als Entwurf sichern", voice: ["entwurf", "speichern", "sichern"] },
    ],
    consume: [
      { id: "play",    label: "Abspielen",          voice: ["abspielen", "play", "hören", "anhören"] },
      { id: "summary", label: "KI-Zusammenfassung", voice: ["zusammenfassung", "zusammenfassen"] },
      { id: "save",    label: "Merken",             voice: ["merken", "später"] },
    ],
  },

  /* POSTING – Querschnitts-Ebene (unterster Balken am Whiteboard) */
  posting: {
    voice: ["posten", "veröffentlichen", "teilen", "publish"],
    targets: [
      { id: "public",    label: "Öffentlich" },
      { id: "community", label: "Community" },
      { id: "friends",   label: "Freunde" },
      { id: "family",    label: "Familie" },
      { id: "private",   label: "Nur ich" },
    ],
  },

  /* Globale Sprachbefehle */
  voiceCommands: {
    wake:    ["flow", "podflow", "hey flow"],
    back:    ["zurück", "back"],
    home:    ["home", "übersicht", "startseite"],
    next:    ["weiter", "nächste", "runter"],
    prev:    ["vorher", "vorherige", "hoch"],
    open:    ["öffnen", "auswählen", "ok", "los"],
    produce: ["produzieren", "aufnahme modus", "produktion"],
    consume: ["konsumieren", "hören modus", "anhören modus", "konsum"],
    design:  ["design"],
    stop:    ["stopp", "stop", "abbrechen"],
    help:    ["hilfe", "help", "gesten"],
    wakeOn:  ["wachwort an", "immer zuhören"],
    wakeOff: ["wachwort aus", "nicht mehr zuhören"],
  },
};
