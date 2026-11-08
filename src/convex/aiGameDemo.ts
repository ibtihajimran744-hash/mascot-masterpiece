/**
 * Zorbi AI Gamified Learning Demo — backend pipeline.
 *
 * Flow (all server-side, no RAG / no embeddings / no training):
 *  1. Client extracts text from PDF/DOCX/PPTX (browser libraries) OR sends
 *     an image for OCR (Gemini vision).
 *  2. Client calls generateGameFromContent with the extracted text / image.
 *  3. This action sends the content to the configured AI provider (Gemini free
 *     tier by default) with a structured-output prompt.
 *  4. The response is parsed and validated against the ExpectedGameSchema.
 *  5. On success, return the validated game JSON. On failure, return a useful
 *     error (never fake results).
 *
 * Provider architecture: a small provider adapter (`createProvider`) selects the
 * backend from env vars so the model name and provider are not hardcoded in the
 * rest of the app.
 */

import { v } from "convex/values";
import { action } from "./_generated/server";

// ---------------------------------------------------------------------------
// Provider adapter
// ---------------------------------------------------------------------------

type ProviderType = "gemini";

interface ProviderConfig {
  type: ProviderType;
  baseUrl: string;
  model: string;
}

function getProviderConfig(): ProviderConfig {
  const provider =
    (process.env.AI_PROVIDER as ProviderType | undefined) ?? "gemini";
  const model =
    process.env.GEMINI_MODEL ||
    process.env.AI_MODEL ||
    "gemini-2.5-flash-lite"; // free-tier-friendly

  if (provider === "gemini") {
    const baseUrl = process.env.GEMINI_API_URL || "https://generativelanguage.googleapis.com/v1beta/models";
    return { type: "gemini", baseUrl, model };
  }

  // Unknown provider — fall back to Gemini config shape but the call will fail
  // with a clear error if no Gemini key is present.
  return { type: "gemini", baseUrl: "", model };
}

// ---------------------------------------------------------------------------
// Schema-validated game JSON
// ---------------------------------------------------------------------------

/** Shape we expect back from the AI. */
export interface Question {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface Quest {
  title: string;
  difficulty: "easy" | "medium" | "hard";
  xp: number;
  questions: Question[];
}

export interface Game {
  title: string;
  description: string;
  quests: Quest[];
}

const MAX_QUESTS = 5;
const MAX_QUESTIONS_PER_QUEST = 5;
const MAX_CONTENT_CHARS = 12_000; // limit AI input size

/** Sanitize a string for safe embedding in a prompt. */
function sanitizeCandidate(s: unknown): string {
  if (typeof s !== "string") return "";
  return s
    .slice(0, 2000)
    .replace(/<[^>]*>/g, "")
    .trim();
}

/** Lightweight schema validation of the AI output. Returns null on failure. */
function validateGame(json: unknown): Game | null {
  if (!json || typeof json !== "object") return null;
  const obj = json as Record<string, unknown>;

  if (!obj.title || typeof obj.title !== "string") return null;
  if (!obj.description || typeof obj.description !== "string") return null;
  if (!Array.isArray(obj.quests) || obj.quests.length === 0) return null;
  if (obj.quests.length > MAX_QUESTS) return null;

  const quests: Quest[] = [];
  for (const q of obj.quests) {
    if (!q || typeof q !== "object") return null;
    const qq = q as Record<string, unknown>;
    if (!qq.title || typeof qq.title !== "string") return null;
    if (typeof qq.difficulty !== "string" || !["easy", "medium", "hard"].includes(qq.difficulty)) return null;
    if (typeof qq.xp !== "number" || qq.xp <= 0 || qq.xp > 10000) return null;
    if (!Array.isArray(qq.questions) || qq.questions.length === 0) return null;
    if (qq.questions.length > MAX_QUESTIONS_PER_QUEST) return null;

    const questions: Question[] = [];
    for (const item of qq.questions) {
      if (!item || typeof item !== "object") return null;
      const it = item as Record<string, unknown>;
      if (!it.question || typeof it.question !== "string") return null;
      if (!Array.isArray(it.options) || it.options.length < 2) return null;
      if (typeof it.correctAnswer !== "string") return null;
      if (typeof it.explanation !== "string") return null;
      const opts = it.options.filter((o): o is string => typeof o === "string");
      if (opts.length < 2 || !opts.includes(it.correctAnswer)) return null;
      questions.push({
        question: it.question.trim(),
        options: opts.map(sanitizeCandidate),
        correctAnswer: it.correctAnswer.trim(),
        explanation: it.explanation.trim(),
      });
    }

    quests.push({
      title: qq.title.trim(),
      difficulty: qq.difficulty as "easy" | "medium" | "hard",
      xp: Math.round(qq.xp),
      questions,
    });
  }

  return {
    title: obj.title.trim().slice(0, 120),
    description: obj.description.trim().slice(0, 500),
    quests,
  };
}

// ---------------------------------------------------------------------------
// Provider call
// ---------------------------------------------------------------------------

async function callGemini(
  config: ProviderConfig,
  content: string,
): Promise<unknown> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "AI provider is not configured: missing GEMINI_API_KEY environment variable.",
    );
  }

  const url = `${config.baseUrl}/${config.model}:generateContent?key=${apiKey}`;

  const body = {
    contents: [
      {
        parts: [
          { text: CONTENT_PROMPT },
          { text: `SOURCE DOCUMENT:\n\n${content}` },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.6,
      topK: 10,
      topP: 0.95,
      maxOutputTokens: 8192,
      responseMimeType: "application/json",
    },
  };

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => "");
    if (resp.status === 429) {
      throw new Error(
        "AI quota exhausted. The free tier limit was reached. Please wait a moment and try again.",
      );
    }
    if (resp.status === 400) {
      throw new Error(
        "The document content could not be processed by the AI provider. Try a shorter or clearer document.",
      );
    }
    throw new Error(
      `AI provider request failed (HTTP ${resp.status}). Please try again later.`,
    );
  }

  const data = (await resp.json().catch(() => null)) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  if (!data?.candidates?.length) {
    throw new Error(
      "The AI provider returned an empty response. Please try again.",
    );
  }

  const last = data.candidates[data.candidates.length - 1];
  const textPart = last?.content?.parts?.[0]?.text;
  if (!textPart) {
    throw new Error(
      "The AI provider returned a response without usable content. Please try again.",
    );
  }

  // The model should return JSON. Try to parse it, including markdown-fenced JSON.
  const trimmed = textPart.trim();
  const candidate = trimmed.startsWith("``")
    ? trimmed
    : trimmed;

  let parsed: unknown;
  // Strip markdown code fences if present.
  const fenceStripped =
    candidate.startsWith("```json")
      ? candidate.slice(7).trim()
      : candidate.startsWith("```")
        ? candidate.slice(3).trim()
        : candidate;
  const closingFenceIdx = fenceStripped.indexOf("```");
  const jsonCandidate =
    closingFenceIdx >= 0 ? fenceStripped.slice(0, closingFenceIdx).trim() : fenceStripped;

  try {
    parsed = JSON.parse(jsonCandidate);
  } catch {
    throw new Error(
      "The AI provider returned a response that was not valid JSON. Please try again.",
    );
  }

  return parsed;
}

// ---------------------------------------------------------------------------
// Public action
// ---------------------------------------------------------------------------

const CONTENT_PROMPT = `You are an educational game generator for Zorbi, a personalized learning platform.

Read the SOURCE DOCUMENT below and create an interactive gamified learning experience based ONLY on the information in that document. Do not add any facts, names, numbers, or concepts that are not present in the source document. If the document is too short or lacks teachable content, return a minimal valid game with one easy quest and one question derived from the document.

Rules:
- Generate between 1 and 5 quests.
- Each quest must have 1 to 5 multiple-choice questions.
- Each question must have 2 to 5 options.
- Each question must have exactly one correct answer that appears in the options.
- Each question must include a concise explanation of the correct answer.
- Use only information from the source document.
- Do not output HTML, JavaScript, or any executable code. Output only JSON.
- The JSON must match this exact structure:

{
  "title": "Short adventure title",
  "description": "One-sentence description of the adventure.",
  "quests": [
    {
      "title": "Quest title",
      "difficulty": "easy" | "medium" | "hard",
      "xp": 100,
      "questions": [
        {
          "question": "A clear question based on the document.",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctAnswer": "Option B",
          "explanation": "Why this is correct, based on the document."
        }
      ]
    }
  ]
}

Return ONLY the JSON object, with no markdown, no commentary, no extra text.`;

export const generateGameFromContent = action({
  args: {
    content: v.string(),
    mode: v.union(v.literal("text"), v.literal("image_ocr")),
  },
  handler: async (_ctx, args) => {
    const content = args.content.trim();
    if (content.length === 0) {
      return {
        ok: false,
        error: "The document content was empty. Please upload a document with readable text.",
      };
    }
    if (content.length > MAX_CONTENT_CHARS) {
      return {
        ok: false,
        error: `The document is too long (${content.length} characters). Please upload a shorter document (max ${MAX_CONTENT_CHARS.toLocaleString()} characters of text).`,
      };
    }

    const config = getProviderConfig();

    try {
      const raw = await callGemini(config, content);
      const game = validateGame(raw);

      if (!game || game.quests.length === 0) {
        return {
          ok: false,
          error:
            "The AI generated a response, but it did not contain a valid learning game. Please try a different document.",
        };
      }

      return { ok: true, game };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      return { ok: false, error: message };
    }
  },
});

// ---------------------------------------------------------------------------
// OCR path for images / scanned PDFs
// ---------------------------------------------------------------------------

const OCR_PROMPT = `You are an OCR and educational content extractor for Zorbi.

Examine the image below. Extract ALL readable text from it. If the image contains a document, slide, screenshot, or page with educational content, return a JSON object with:
- "text": the full extracted text (as much as is readable)
- "summary": a 1-2 sentence summary of what the image contains

Return ONLY this JSON object, with no markdown and no extra text:

{"text": "...", "summary": "..."}

If the image is blank, corrupted, or contains no readable text, return: {"text": "", "summary": "no readable content"}`;

export const extractContentFromImage = action({
  args: {
    imageDataUrl: v.string(),
  },
  handler: async (_ctx, args) => {
    const imageDataUrl = args.imageDataUrl.trim();
    if (!imageDataUrl.startsWith("data:image/")) {
      return {
        ok: false,
        error: "Invalid image data.",
      };
    }

    const config = getProviderConfig();
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        ok: false,
        error: "AI provider is not configured: missing GEMINI_API_KEY.",
      };
    }

    const url = `${config.baseUrl}/${config.model}:generateContent?key=${apiKey}`;

    const mimeMatch = imageDataUrl.match(/^data:([^;]+);base64,/);
    if (!mimeMatch) {
      return { ok: false, error: "Invalid image data URL." };
    }
    const mimeType = mimeMatch[1];

    const body = {
      contents: [
        {
          parts: [
            { text: OCR_PROMPT },
            {
              inlineData: {
                mimeType,
                data: imageDataUrl.slice(imageDataUrl.indexOf(",") + 1),
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 4096,
      },
    };

    try {
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!resp.ok) {
        const text = await resp.text().catch(() => "");
        if (resp.status === 429) {
          return { ok: false, error: "AI quota exhausted. Please wait and try again." };
        }
        return { ok: false, error: `Image analysis failed (HTTP ${resp.status}). Please try again.` };
      }

      const data = (await resp.json().catch(() => null)) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };

      if (!data?.candidates?.length) {
        return { ok: false, error: "Image analysis returned no response. Please try again." };
      }

      const text = data.candidates[data.candidates.length - 1]?.content?.parts?.[0]?.text;
      if (!text) {
        return { ok: false, error: "Image analysis returned no usable text. Please try a clearer image." };
      }

      // Try to parse the JSON response.
      let parsed: { text?: string; summary?: string } = { text: "", summary: "" };
      try {
        const fenceStripped =
          text.startsWith("```json")
            ? text.slice(7).trim()
            : text.startsWith("```")
              ? text.slice(3).trim()
              : text.trim();
        const closingFenceIdx = fenceStripped.indexOf("```");
        const jsonCandidate =
          closingFenceIdx >= 0 ? fenceStripped.slice(0, closingFenceIdx).trim() : fenceStripped;
        parsed = JSON.parse(jsonCandidate);
      } catch {
        // If the model returned plain text, use it as the extracted text.
        parsed = { text, summary: "" };
      }

      const extractedText = typeof parsed.text === "string" ? parsed.text.trim() : "";
      if (extractedText.length === 0) {
        return {
          ok: false,
          error: "No readable text could be extracted from this image. Try a clearer image or a different file.",
        };
      }

      return {
        ok: true,
        text: extractedText,
        summary:
          typeof parsed.summary === "string" ? parsed.summary.trim() : "Image content extracted.",
      };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred.";
      return { ok: false, error: message };
    }
  },
});

// ---------------------------------------------------------------------------
// Rate limit hint for the client (metadata only — real limiting is server-side)
// ---------------------------------------------------------------------------

export const aiDemoConfig = action({
  args: {},
  handler: async () => {
    return {
      maxUploadSizeMB: 10,
      acceptedMimeTypes: [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "image/jpeg",
        "image/png",
      ],
      acceptedExtensions: ["pdf", "docx", "pptx", "jpg", "jpeg", "png"],
      maxContentChars: MAX_CONTENT_CHARS,
      maxQuests: MAX_QUESTS,
      provider: getProviderConfig().type,
      model: getProviderConfig().model,
    };
  },
});
