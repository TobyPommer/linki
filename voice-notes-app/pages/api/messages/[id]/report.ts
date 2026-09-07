import type { NextApiRequest, NextApiResponse } from "next";
import { reportMessage, getMessageById } from "@/lib/db";
import { REPORT_THRESHOLD } from "@/lib/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  const id = String(req.query.id);
  const existing = getMessageById(id);
  if (!existing) {
    return res.status(404).json({ error: "not found" });
  }

  const updated = reportMessage(id, REPORT_THRESHOLD);
  return res.status(200).json({ message: updated });
}
