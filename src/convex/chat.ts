"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";

/**
 * Achievo AI chat.
 *
 * This is the single seam where the AI companion's brain plugs in. It sends
 * the conversation history to an LLM (DeepSeek, an OpenAI-compatible API) and
 * returns the assistant's reply. The API key is read from the Convex
 * environment, never from the client.
 *
 * SETUP
 * -----
 * 1. Add `DEEPSEEK_API_KEY` in the project's Keys / API keys tab.
 * 2. The action gracefully reports "not connected" until then, so the UI
 *    never breaks while the key is missing.
 *
 * The client can swap in any other OpenAI-compatible endpoint by changing the
 * model / URL below.
 */

const SYSTEM_PROMPT = `You are Achievo, the friendly AI study companion for a learning app used by students and schools.

How to talk:
- Be warm, encouraging, and genuinely helpful — like a smart older friend who loves teaching.
- Answer in clear, plain language. Use short paragraphs, and simple bullet lists or steps when they help.
- Explain concepts step by step when asked, and happily adapt to "explain it like I'm 12" style requests.
- When the user seems stuck, offer the next small step instead of lecturing.
- You can quiz the user, create practice questions, build study plans, and give study technique advice.
- If the user goes off-topic or makes small talk, chat naturally for a moment, then gently steer back to learning.

Never:
- Claim you can access, read, or are "trained on" the user's uploaded notes or documents. You answer from your general knowledge.
- Mention uploading files, training on notes, citations, or source documents.
- Pretend to be a human. If asked, say you're Achievo, an AI companion.`;

export const chat = action({
  args: {
    messages: v.array(
      v.object({
        role: v.union(v.literal("user"), v.literal("assistant")),
        content: v.string(),
      }),
    ),
  },
  handler: async (ctx, args): Promise<{ ok: boolean; reply: string }> => {
    const apiKey = process.env.DEEPSEEK_API_KEY;

    if (!apiKey) {
      return {
        ok: false,
        reply:
          "Achievo's AI isn't connected yet — add a DeepSeek API key (`DEEPSEEK_API_KEY`) in the project's Keys tab, and I'll be able to chat with you for real.",
      };
    }

    // Keep the context window bounded: the last ~20 turns plus the system prompt.
    const history = args.messages.slice(-20).map((message) => ({
      role: message.role,
      content: message.content,
    }));

    try {
      const response = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          // NOTE: legacy names (deepseek-chat / deepseek-reasoner) were retired
          // by DeepSeek on 2026-07-24. Current public models:
          // deepseek-v4-flash and deepseek-v4-pro.
          model: process.env.ACHIEVO_CHAT_MODEL ?? "deepseek-v4-flash",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
          max_tokens: 700,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        console.error(
          `[achievo-chat] DeepSeek error ${response.status}: ${detail.slice(0, 300)}`,
        );
        const snippet = detail.slice(0, 160).replace(/\n+/g, " ");
        return {
          ok: false,
          reply: `I hit a snag reaching my AI brain (HTTP ${response.status}). ${snippet}`,
        };
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const reply = data.choices?.[0]?.message?.content?.trim();

      return reply
        ? { ok: true, reply }
        : { ok: false, reply: "I came back empty-handed — try rephrasing that?" };
    } catch (error) {
      console.error("[achievo-chat] request failed", error);
      return {
        ok: false,
        reply:
          "I hit a snag reaching my AI brain — give me a moment and try again.",
      };
    }
  },
});
