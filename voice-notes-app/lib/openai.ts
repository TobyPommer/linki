import OpenAI from "openai";
import fs from "fs";

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not set");
    }
    client = new OpenAI({ apiKey });
  }
  return client;
}

export async function transcribeAudio(filePath: string): Promise<string> {
  const openai = getClient();
  const transcription = await openai.audio.transcriptions.create({
    file: fs.createReadStream(filePath),
    model: "whisper-1",
    language: "de",
  });
  return transcription.text.trim();
}

export async function moderateText(
  text: string
): Promise<{ flagged: boolean; reason: string | null }> {
  if (!text) {
    return { flagged: false, reason: null };
  }
  const openai = getClient();
  const result = await openai.moderations.create({
    model: "omni-moderation-latest",
    input: text,
  });
  const res = result.results[0];
  if (!res.flagged) {
    return { flagged: false, reason: null };
  }
  const categories = Object.entries(res.categories)
    .filter(([, value]) => value)
    .map(([key]) => key);
  return { flagged: true, reason: categories.join(", ") || "policy violation" };
}

export async function embedText(text: string): Promise<number[]> {
  const openai = getClient();
  const result = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return result.data[0].embedding;
}

export async function extractTags(transcript: string): Promise<string[]> {
  if (!transcript || transcript.trim().length < 3) {
    return [];
  }
  const openai = getClient();
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "Du extrahierst 2 bis 5 kurze Themen-Schlagworte (je 1-2 Wörter, auf Deutsch, klein geschrieben) aus einer transkribierten Sprachnachricht. Antworte ausschließlich mit den Schlagworten, kommagetrennt, ohne weitere Erklärung.",
      },
      { role: "user", content: transcript },
    ],
    temperature: 0.2,
    max_tokens: 60,
  });
  const raw = completion.choices[0]?.message?.content ?? "";
  return raw
    .split(",")
    .map((tag) => tag.trim().toLowerCase())
    .filter((tag) => tag.length > 0)
    .slice(0, 5);
}
