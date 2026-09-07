import type { NextApiRequest, NextApiResponse } from "next";
import os from "os";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { readRawBody } from "@/lib/rawBody";
import { transcribeAudio, embedText } from "@/lib/openai";
import { cosineSimilarity } from "@/lib/similarity";
import { listPublishedWithEmbeddings } from "@/lib/db";
import { CATEGORY_LABELS } from "@/lib/types";

export const config = {
  api: {
    bodyParser: false,
  },
};

const TOP_N = 10;
const MIN_SCORE = 0.15;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  let buffer: Buffer;
  try {
    buffer = await readRawBody(req);
  } catch {
    return res.status(413).json({ error: "payload too large" });
  }
  if (buffer.length === 0) {
    return res.status(400).json({ error: "empty query" });
  }

  const tmpPath = path.join(os.tmpdir(), `query-${randomUUID()}.webm`);
  fs.writeFileSync(tmpPath, buffer);

  try {
    const queryText = await transcribeAudio(tmpPath);
    if (!queryText.trim()) {
      return res.status(200).json({ queryText: "", results: [] });
    }

    const queryEmbedding = await embedText(queryText);
    const candidates = listPublishedWithEmbeddings();

    const scored = candidates
      .map((msg) => ({
        message: msg,
        score: msg.embedding ? cosineSimilarity(queryEmbedding, msg.embedding) : 0,
      }))
      .filter((entry) => entry.score >= MIN_SCORE)
      .sort((a, b) => b.score - a.score)
      .slice(0, TOP_N)
      .map((entry) => ({
        id: entry.message.id,
        score: entry.score,
        transcript: entry.message.transcript,
        category: entry.message.category,
        categoryLabel: CATEGORY_LABELS[entry.message.category],
        hasSolution: entry.message.hasSolution,
        tags: entry.message.tags,
        durationSec: entry.message.durationSec,
        createdAt: entry.message.createdAt,
      }));

    return res.status(200).json({ queryText, results: scored });
  } finally {
    fs.unlink(tmpPath, () => undefined);
  }
}
