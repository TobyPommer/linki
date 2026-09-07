import type { NextApiRequest, NextApiResponse } from "next";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { AUDIO_DIR, insertMessage, getMessageById } from "@/lib/db";
import { readRawBody } from "@/lib/rawBody";
import { processRecording, MAX_DURATION_SEC } from "@/lib/pipeline";
import type { Category } from "@/lib/types";

export const config = {
  api: {
    bodyParser: false,
  },
};

const VALID_CATEGORIES: Category[] = ["help", "vent", "problem"];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  const category = String(req.query.category ?? "");
  const durationSec = Number(req.query.durationSec ?? 0);
  const hasSolution = req.query.hasSolution === "true";

  if (!VALID_CATEGORIES.includes(category as Category)) {
    return res.status(400).json({ error: "invalid category" });
  }
  if (!durationSec || durationSec <= 0 || durationSec > MAX_DURATION_SEC + 5) {
    return res.status(400).json({ error: "invalid duration" });
  }

  let buffer: Buffer;
  try {
    buffer = await readRawBody(req);
  } catch {
    return res.status(413).json({ error: "payload too large" });
  }
  if (buffer.length === 0) {
    return res.status(400).json({ error: "empty upload" });
  }

  const id = randomUUID();
  const audioFileName = `${id}.webm`;
  const audioPath = path.join(AUDIO_DIR, audioFileName);
  fs.writeFileSync(audioPath, buffer);

  insertMessage({
    id,
    audioPath: audioFileName,
    durationSec,
    category: category as Category,
    hasSolution,
  });

  await processRecording(id, audioPath);

  const message = getMessageById(id);
  return res.status(201).json({ message });
}
