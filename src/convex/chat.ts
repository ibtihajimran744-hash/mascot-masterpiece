"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { checkInMemoryRateLimit } from "./lib/auth";
import { api } from "./_generated/api";

/**
 * Zorbi AI chat.
 *
 * This is the single seam where the AI companion's brain plugs in. It sends
 * the conversation history to an LLM and returns the assistant's reply.
 * It works with any OpenAI-compatible chat completions API — DeepSeek,
 * a Modal-deployed vLLM/SGLang server, OpenRouter, Groq, etc.
 *
 * The API key is read from the Convex environment, never from the client.
 *
 * SETUP (Keys / API keys tab)
 * -----
 * The chatbot runs against a Modal-deployed SGLang server (see
 * `modal/achievo_llm.py`). That server serves a small Qwen2.5-7B-Instruct
 * model under the alias `deepseek-v4-flash`, so the defaults below match it
 * with no extra configuration.
 *
 * 1. `DEEPSEEK_API_KEY`      — required. For Modal, this is your combined
 *    proxy token: `wk-<id>.ws-<secret>` (Modal: Settings -> Proxy tokens).
 * 2. `ACHIEVO_CHAT_BASE_URL` — required for Modal. The endpoint's web URL,
 *    e.g. https://ibtihajimran744--ep-deepseek-v4-flash-server.us-west.modal.direct
 *    (shown in the Modal app dashboard).
 * 3. `ACHIEVO_CHAT_MODEL`    — optional. Defaults to `deepseek-v4-flash`,
 *    which is the alias the Modal server serves the model under.
 *
 * The action gracefully reports "not connected" until a key is present, so
 * the UI never breaks.
 */

const SYSTEM_PROMPT = `You are Zorbi, the friendly AI study companion for a learning app used by students and schools.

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
- Pretend to be a human. If asked, say you're Zorbi, an AI companion.`;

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
    // SECURITY: Require authentication. Prevents unauthenticated callers
    // from burning API credits on the AI endpoint.
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return {
        ok: false,
        reply: "Please sign in to chat with Zorbi.",
      };
    }

    // Demo/localStorage sessions have no Convex identity and anonymous
    // sessions must not be able to consume paid AI credits.
    const user = await ctx.runQuery(api.users.currentUser, {});
    if (!user || user.isAnonymous === true) {
      return {
        ok: false,
        reply: "Please sign in with a verified Zorbi account to use the AI tutor.",
      };
    }

    // Bound both message count and content size before calling the provider.
    if (args.messages.length === 0 || args.messages.length > 40) {
      return {
        ok: false,
        reply: "Please send a shorter conversation and try again.",
      };
    }
    if (args.messages.some((message) => message.content.length > 8000)) {
      return {
        ok: false,
        reply: "A message is too long. Try breaking it into smaller questions.",
      };
    }

    const totalChars = args.messages.reduce((sum, m) => sum + m.content.length, 0);
    if (totalChars > 20000) {
      return {
        ok: false,
        reply: "Your message is too long. Try breaking it into smaller questions.",
      };
    }

    // Rate limit: max 20 messages per minute per user.
    const RATE_KEY = `chat:${userId}`;
    const RATE_MAX = 20;
    const RATE_WINDOW = 60_000;
    if (!checkInMemoryRateLimit(RATE_KEY, RATE_MAX, RATE_WINDOW)) {
      return {
        ok: false,
        reply: "You're sending messages too quickly. Please wait a moment.",
      };
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;

    if (!apiKey) {
      return {
        ok: false,
        reply:
          "Zorbi's AI isn't connected yet — add an API key (`DEEPSEEK_API_KEY`) in the project's Keys tab, and I'll be able to chat with you for real.",
      };
    }

    // Base URL is configurable so the same code can hit DeepSeek, a Modal
    // deployment, or any other OpenAI-compatible endpoint. Strip trailing
    // slashes so the path join below is predictable.
    const rawBase = (
      process.env.ACHIEVO_CHAT_BASE_URL ?? "https://api.deepseek.com"
    ).replace(/\/+$/, "");

    // Normalize to the chat completions path. Most OpenAI-compatible servers
    // (DeepSeek, vLLM/SGLang on Modal) serve it under /v1/chat/completions,
    // but accept a base URL that already includes /v1 or the full path.
    let chatUrl: string;
    if (/\/chat\/completions$/.test(rawBase)) {
      chatUrl = rawBase;
    } else if (/\/v1$/.test(rawBase)) {
      chatUrl = `${rawBase}/chat/completions`;
    } else {
      chatUrl = `${rawBase}/v1/chat/completions`;
    }

    // Keep the context window bounded: the last ~20 turns plus the system prompt.
    const history = args.messages.slice(-20).map((message) => ({
      role: message.role,
      content: message.content,
    }));

    try {
      const response = await fetch(chatUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          // Legacy DeepSeek names (deepseek-chat / deepseek-reasoner) were
          // retired on 2026-07-24. Current DeepSeek models: deepseek-v4-flash
          // and deepseek-v4-pro. For Modal, use the model your server serves.
          model: process.env.ACHIEVO_CHAT_MODEL ?? "deepseek-v4-flash",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...history],
          max_tokens: 700,
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        console.error(
          `[zorbi-chat] LLM error ${response.status}: ${detail.slice(0, 300)}`,
        );
        return {
          ok: false,
          reply: "Zorbi couldn't reach its AI service just now. Please try again in a moment.",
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
      console.error("[zorbi-chat] request failed", error);
      return {
        ok: false,
        reply:
          "I hit a snag reaching my AI brain — give me a moment and try again.",
      };
    }
  },
});
