export type Category = "help" | "vent" | "problem";

export type MessageStatus = "processing" | "published" | "blocked" | "under_review";

export interface VoiceMessage {
  id: string;
  createdAt: string;
  audioPath: string;
  durationSec: number;
  transcript: string | null;
  category: Category;
  hasSolution: boolean;
  tags: string[];
  embedding: number[] | null;
  status: MessageStatus;
  reportCount: number;
  moderationReason: string | null;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  help: "Sucht Hilfe zu einem Thema",
  vent: "Möchte etwas loswerden",
  problem: "Spricht ein Problem an",
};

export const REPORT_THRESHOLD = 3;
