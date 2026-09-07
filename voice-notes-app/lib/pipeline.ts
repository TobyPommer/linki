import { finalizeMessage } from "./db";
import { transcribeAudio, moderateText, embedText, extractTags } from "./openai";

const MAX_DURATION_SEC = 180;

export async function processRecording(id: string, filePath: string): Promise<void> {
  try {
    const transcript = await transcribeAudio(filePath);
    const moderation = await moderateText(transcript);

    if (moderation.flagged) {
      finalizeMessage(id, {
        transcript,
        tags: [],
        embedding: null,
        status: "blocked",
        moderationReason: moderation.reason,
      });
      return;
    }

    const [tags, embedding] = await Promise.all([
      extractTags(transcript),
      embedText(transcript || " "),
    ]);

    finalizeMessage(id, {
      transcript,
      tags,
      embedding,
      status: "published",
    });
  } catch (err) {
    finalizeMessage(id, {
      transcript: "",
      tags: [],
      embedding: null,
      status: "blocked",
      moderationReason: err instanceof Error ? err.message : "processing failed",
    });
  }
}

export { MAX_DURATION_SEC };
