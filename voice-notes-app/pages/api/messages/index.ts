import type { NextApiRequest, NextApiResponse } from "next";
import { listPublishedMessages } from "@/lib/db";
import type { Category } from "@/lib/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }

  const category = req.query.category ? String(req.query.category) : undefined;
  const q = req.query.q ? String(req.query.q) : undefined;

  const messages = listPublishedMessages({
    category: category as Category | undefined,
    q,
  });

  return res.status(200).json({ messages });
}
