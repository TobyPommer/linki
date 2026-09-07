import type { NextApiRequest, NextApiResponse } from "next";
import fs from "fs";
import path from "path";
import { AUDIO_DIR, getMessageById } from "@/lib/db";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }

  const id = String(req.query.id);
  const message = getMessageById(id);
  if (!message || message.status === "blocked") {
    return res.status(404).json({ error: "not found" });
  }

  const filePath = path.join(AUDIO_DIR, message.audioPath);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "not found" });
  }

  res.setHeader("Content-Type", "audio/webm");
  fs.createReadStream(filePath).pipe(res);
}
