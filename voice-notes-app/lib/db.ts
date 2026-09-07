import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import type { Category, MessageStatus, VoiceMessage } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "voice-notes.db");
export const AUDIO_DIR = path.join(DATA_DIR, "audio");

if (!fs.existsSync(AUDIO_DIR)) {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
}

declare global {
  // eslint-disable-next-line no-var
  var __voiceNotesDb: Database.Database | undefined;
}

function createConnection(): Database.Database {
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      audio_path TEXT NOT NULL,
      duration_sec REAL NOT NULL,
      transcript TEXT,
      category TEXT NOT NULL,
      has_solution INTEGER NOT NULL DEFAULT 0,
      tags TEXT NOT NULL DEFAULT '[]',
      embedding TEXT,
      status TEXT NOT NULL DEFAULT 'processing',
      report_count INTEGER NOT NULL DEFAULT 0,
      moderation_reason TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status);
    CREATE INDEX IF NOT EXISTS idx_messages_category ON messages(category);
  `);
  return db;
}

export function getDb(): Database.Database {
  if (!global.__voiceNotesDb) {
    global.__voiceNotesDb = createConnection();
  }
  return global.__voiceNotesDb;
}

interface MessageRow {
  id: string;
  created_at: string;
  audio_path: string;
  duration_sec: number;
  transcript: string | null;
  category: Category;
  has_solution: number;
  tags: string;
  embedding: string | null;
  status: MessageStatus;
  report_count: number;
  moderation_reason: string | null;
}

function rowToMessage(row: MessageRow): VoiceMessage {
  return {
    id: row.id,
    createdAt: row.created_at,
    audioPath: row.audio_path,
    durationSec: row.duration_sec,
    transcript: row.transcript,
    category: row.category,
    hasSolution: !!row.has_solution,
    tags: JSON.parse(row.tags || "[]"),
    embedding: row.embedding ? JSON.parse(row.embedding) : null,
    status: row.status,
    reportCount: row.report_count,
    moderationReason: row.moderation_reason,
  };
}

export function insertMessage(input: {
  id: string;
  audioPath: string;
  durationSec: number;
  category: Category;
  hasSolution: boolean;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO messages (id, created_at, audio_path, duration_sec, category, has_solution, status)
     VALUES (@id, @createdAt, @audioPath, @durationSec, @category, @hasSolution, 'processing')`
  ).run({
    id: input.id,
    createdAt: new Date().toISOString(),
    audioPath: input.audioPath,
    durationSec: input.durationSec,
    category: input.category,
    hasSolution: input.hasSolution ? 1 : 0,
  });
}

export function finalizeMessage(
  id: string,
  data: {
    transcript: string;
    tags: string[];
    embedding: number[] | null;
    status: MessageStatus;
    moderationReason?: string | null;
  }
): void {
  const db = getDb();
  db.prepare(
    `UPDATE messages
     SET transcript = @transcript,
         tags = @tags,
         embedding = @embedding,
         status = @status,
         moderation_reason = @moderationReason
     WHERE id = @id`
  ).run({
    id,
    transcript: data.transcript,
    tags: JSON.stringify(data.tags),
    embedding: data.embedding ? JSON.stringify(data.embedding) : null,
    status: data.status,
    moderationReason: data.moderationReason ?? null,
  });
}

export function getMessageById(id: string): VoiceMessage | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(id) as
    | MessageRow
    | undefined;
  return row ? rowToMessage(row) : null;
}

export function listPublishedMessages(filter: {
  category?: Category;
  q?: string;
}): VoiceMessage[] {
  const db = getDb();
  let query = `SELECT * FROM messages WHERE status = 'published'`;
  const params: Record<string, string> = {};

  if (filter.category) {
    query += ` AND category = @category`;
    params.category = filter.category;
  }
  if (filter.q) {
    query += ` AND (transcript LIKE @q OR tags LIKE @q)`;
    params.q = `%${filter.q}%`;
  }
  query += ` ORDER BY created_at DESC LIMIT 200`;

  const rows = db.prepare(query).all(params) as MessageRow[];
  return rows.map(rowToMessage);
}

export function listPublishedWithEmbeddings(): VoiceMessage[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM messages WHERE status = 'published' AND embedding IS NOT NULL`
    )
    .all() as MessageRow[];
  return rows.map(rowToMessage);
}

export function reportMessage(id: string, threshold: number): VoiceMessage | null {
  const db = getDb();
  db.prepare(
    `UPDATE messages SET report_count = report_count + 1 WHERE id = ?`
  ).run(id);
  const msg = getMessageById(id);
  if (msg && msg.reportCount >= threshold && msg.status === "published") {
    db.prepare(`UPDATE messages SET status = 'under_review' WHERE id = ?`).run(id);
    return getMessageById(id);
  }
  return msg;
}
