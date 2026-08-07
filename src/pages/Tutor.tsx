import { motion } from "framer-motion";
import {
  ArrowRight,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAction } from "convex/react";
import { BlobLogo } from "@/components/mascot/BlobLogo";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { api } from "@/convex/_generated/api";

interface Message {
  id: number;
  from: "user" | "tutor";
  text: string;
  /** true when the reply is a fallback/error message from the AI layer. */
  error?: boolean;
}

const GREETING_ID = 0;

const initialMessages: Message[] = [
  {
    id: GREETING_ID,
    from: "tutor",
    text: "Hey, I'm Achievo — your AI study companion. Ask me about anything you're learning: a confusing concept, a practice question, or a plan for the week ahead. I'm all ears.",
  },
];

const suggestions = [
  "Explain photosynthesis simply",
  "Quiz me on world history",
  "Help me plan a study week",
];

export default function Tutor() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatAction = useAction(api.chat.chat);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, thinking]);

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || thinking) return;
    setInput("");
    const userMessage: Message = { id: Date.now(), from: "user", text };
    setMessages((prev) => [...prev, userMessage]);
    setThinking(true);
    try {
      const history = [...messages, userMessage]
        .filter((m) => m.id !== GREETING_ID)
        .map((m) => ({
          role: m.from === "user" ? ("user" as const) : ("assistant" as const),
          content: m.text,
        }));
      const result = await chatAction({ messages: history });
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          from: "tutor",
          text: result.reply,
          error: !result.ok,
        },
      ]);
    } catch (error) {
      console.error("[achievo-chat] failed to reach the action", error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          from: "tutor",
          text: "Sorry — something went wrong sending that. Please try again in a moment.",
          error: true,
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const clearChat = () => {
    if (thinking) return;
    setMessages(initialMessages);
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="AI Tutor"
        title="A tutor that talks like a friend."
        description="Ask anything — a concept you keep mixing up, a practice question, or “explain it like I'm 12.” Achievo's AI companion answers clearly, patiently, and in plain language."
      />

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
        >
          <div className="grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/60 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Ask",
                description:
                  "Type anything, the way you'd ask a friend — no prompts, no setup, no files required.",
                icon: MessageSquareText,
              },
              {
                step: "02",
                title: "Understand",
                description:
                  "Get clear, friendly explanations at exactly the depth you need — then go deeper if you want.",
                icon: Sparkles,
              },
              {
                step: "03",
                title: "Practice",
                description:
                  "Turn any topic into quizzes, flashcards or a study plan, and get help staying on track.",
                icon: Zap,
              },
            ].map((step) => (
              <motion.div key={step.step} variants={fadeUp} className="bg-card p-8">
                <div className="flex items-center justify-between">
                  <step.icon className="size-5 text-[#5b7fd4]" />
                  <span className="eyebrow">{step.step}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-6 text-muted-foreground">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Interactive chat */}
      <section className="border-y border-border/70 bg-card/40">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-80px" }}
          >
            <SectionHeading
              align="center"
              eyebrow="Try it yourself"
              title="A live chat with your future study partner."
              description="This is a real AI conversation — ask anything and it will answer from its own knowledge. No files, no setup."
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
            className="mx-auto mt-14 flex max-w-3xl flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xl shadow-foreground/5"
          >
            {/* Chat header */}
            <div className="flex items-center gap-3 border-b border-border/70 px-5 py-3.5">
              <span className="flex size-9 items-center justify-center rounded-full bg-muted">
                <BlobLogo className="size-6" />
              </span>
              <div>
                <p className="text-sm font-semibold tracking-tight">Achievo</p>
                <p className="text-[11px] text-muted-foreground">
                  Your AI study companion
                </p>
              </div>
              <span className="ml-auto flex items-center gap-1.5 rounded-full border border-border/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Online
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Clear conversation"
                disabled={thinking || messages.length <= 1}
                onClick={clearChat}
                className="shrink-0 cursor-pointer text-muted-foreground"
              >
                <RotateCcw className="size-4" />
              </Button>
            </div>

            {/* Messages */}
            <div
              ref={scrollRef}
              className="flex h-[400px] flex-col gap-3.5 overflow-y-auto px-5 py-6 sm:h-[440px]"
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.from === "user"
                      ? "max-w-[85%] self-end rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-sm leading-6 text-background"
                      : message.error
                        ? "max-w-[88%] self-start rounded-2xl rounded-bl-md border border-amber-300/50 bg-amber-50/60 px-4 py-2.5 text-sm leading-6 text-foreground"
                        : "max-w-[88%] self-start rounded-2xl rounded-bl-md border border-border/70 bg-muted/60 px-4 py-2.5 text-sm leading-6 text-foreground"
                  }
                >
                  {message.text}
                </div>
              ))}
              {thinking && (
                <div className="flex items-center gap-2 self-start rounded-2xl rounded-bl-md border border-border/70 bg-muted/60 px-4 py-3">
                  <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Thinking…</span>
                </div>
              )}
            </div>

            {/* Suggestions */}
            {messages.length <= 1 && !thinking && (
              <div className="flex flex-wrap gap-2 border-t border-border/70 px-5 pt-3.5">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => sendMessage(suggestion)}
                    className="cursor-pointer rounded-full border border-border/80 bg-muted/40 px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-[#7ea2ff]/50 hover:text-foreground"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2 p-3.5"
            >
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask me anything about what you're learning…"
                className="h-10"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim() || thinking}
                className="shrink-0 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="size-4" />
              </Button>
            </form>
            <p className="px-5 pb-3 text-center text-[11px] text-muted-foreground">
              Achievo is an AI and can make mistakes — double-check anything
              important.
            </p>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-border/80 bg-card p-8 text-center sm:p-10"
          >
            <div className="h-28 w-40">
              <BlobMascot className="h-full w-full" />
            </div>
            <h3 className="max-w-xl text-balance text-2xl font-bold tracking-tight">
              Bring the real thing to your whole study year.
            </h3>
            <p className="max-w-md text-sm leading-6 text-muted-foreground">
              Create a free account and your AI companion goes with you across
              every device, all term long.
            </p>
            <LinkToAuth />
          </motion.div>
        </div>
      </section>
    </PageShell>
  );
}

function LinkToAuth() {
  return (
    <Link to="/auth">
      <Button className="cursor-pointer px-7">
        Start learning free
        <ArrowRight className="ml-2 size-4" />
      </Button>
    </Link>
  );
}
