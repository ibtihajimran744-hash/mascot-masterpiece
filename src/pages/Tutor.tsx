import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  FileText,
  FileUp,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { BlobMascot } from "@/components/mascot/BlobMascot";
import { PageHero, SectionHeading } from "@/components/PageHero";
import { PageShell } from "@/components/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fadeUp, staggerContainer } from "@/lib/motion";

interface Doc {
  id: number;
  name: string;
  kind: string;
}

interface Message {
  id: number;
  from: "user" | "tutor";
  text: string;
  citation?: string;
}

const initialMessages: Message[] = [
  {
    id: 1,
    from: "tutor",
    text: "Hi! I'm your Achievo tutor. Upload your notes, PDFs or slides and I'll train on them — then ask me anything about your course.",
  },
];

const tutorReplies = [
  {
    text: "Good question! Based on the material you've uploaded, this concept is introduced in your notes with a worked example. Here's the key idea: break the problem into the same steps your teacher uses, and the exam marks follow the same pattern.",
    citation: "Sourced from your uploaded documents",
  },
  {
    text: "Let's check your notes on this. The way your slides frame it, the definition comes first, then a diagram, then an example — I'd focus on the diagram's labels, since your teacher tends to ask about those directly.",
    citation: "Sourced from your uploaded documents",
  },
  {
    text: "Here's a practice question built from your material: “Explain the role of the labelled component in the diagram from your notes, and give one example of where it appears in a past exam.” Want me to mark your answer?",
    citation: "Practice question · generated from your chapters",
  },
  {
    text: "I found a related section in your uploads that covers this in more depth. The important distinction your course draws is subtle — the summary table at the end of the chapter compares them side by side.",
    citation: "Sourced from your uploaded documents",
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Tutor() {
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replyIndex = useRef(0);

  const addFile = (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const kind =
      ext === "pdf" ? "PDF" : ["png", "jpg", "jpeg"].includes(ext) ? "Image" : "Document";
    setDocuments((docs) => [
      ...docs,
      { id: Date.now(), name: `${file.name} · ${formatBytes(file.size)}`, kind },
    ]);
    toast.success(`“${file.name}” uploaded — training…`);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) addFile(file);
  };

  const sendMessage = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;
    setInput("");
    setMessages((prev) => [...prev, { id: Date.now(), from: "user", text }]);
    setThinking(true);
    const reply = tutorReplies[replyIndex.current % tutorReplies.length];
    replyIndex.current += 1;
    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, from: "tutor", text: reply.text, citation: reply.citation },
      ]);
      setThinking(false);
    }, 1100);
  };

  return (
    <PageShell>
      <PageHero
        eyebrow="AI Tutor"
        title="Your notes. Your tutor. Your way."
        description="Upload what you study — PDFs, books, slides, handwritten notes — and Achievo builds a private tutor that answers with citations, generates practice questions, and remembers what you're about to forget."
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
                title: "Upload",
                description:
                  "Drop in your notes, PDFs, books and slides. We accept everything you study with.",
                icon: Upload,
              },
              {
                step: "02",
                title: "Train",
                description:
                  "Achievo indexes your material and maps it to your subject — no tagging needed.",
                icon: BrainCircuit,
              },
              {
                step: "03",
                title: "Chat",
                description:
                  "Ask anything. Every answer is grounded in your documents, with citations.",
                icon: Send,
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

      {/* Interactive demo */}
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
              title="A live preview of your future tutor."
              description="Drop in a real file — it stays in your browser. Then ask the tutor anything; watch it answer like it knows your material."
            />
          </motion.div>

          <div className="mx-auto mt-14 grid max-w-5xl gap-6 lg:grid-cols-[0.85fr_1.15fr]">
            {/* Documents panel */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.7 }}
              className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xl shadow-foreground/5"
            >
              <div className="border-b border-border/70 px-5 py-4">
                <p className="text-sm font-semibold tracking-tight">
                  Your study material
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {documents.length === 0
                    ? "No documents yet"
                    : `${documents.length} trained · ready to answer`}
                </p>
              </div>

              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={handleDrop}
                className="m-4 flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border px-6 py-10 text-center transition-colors hover:border-[#7ea2ff]/50 hover:bg-muted/30"
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    fileInputRef.current?.click();
                  }
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.txt"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) addFile(file);
                    event.target.value = "";
                  }}
                />
                <FileUp className="size-7 text-muted-foreground" />
                <p className="mt-4 text-sm font-medium">Drop files here</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  PDF, Word, PowerPoint, images — or click to browse
                </p>
              </div>

              <ul className="space-y-2 px-4 pb-4">
                {documents.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center gap-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-card">
                      <FileText className="size-4 text-[#5b7fd4]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium">{doc.name}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {doc.kind} · trained
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Remove ${doc.name}`}
                      onClick={() =>
                        setDocuments((docs) => docs.filter((d) => d.id !== doc.id))
                      }
                      className="cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Chat panel */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xl shadow-foreground/5"
            >
              <div className="flex items-center gap-2.5 border-b border-border/70 px-5 py-3.5">
                <span className="flex size-8 items-center justify-center rounded-full bg-muted">
                  <BrainCircuit className="size-4 text-foreground" />
                </span>
                <div>
                  <p className="text-sm font-semibold tracking-tight">
                    Your Tutor
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {documents.length > 0
                      ? `Trained on ${documents.length} document${documents.length > 1 ? "s" : ""}`
                      : "Waiting for material to train on"}
                  </p>
                </div>
                <span className="ml-auto flex items-center gap-1.5 rounded-full border border-border/80 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  {documents.length > 0 ? "Ready" : "Idle"}
                </span>
              </div>

              <div className="flex h-[340px] flex-col gap-3.5 overflow-y-auto px-5 py-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={
                      message.from === "user"
                        ? "max-w-[85%] self-end rounded-2xl rounded-br-md bg-foreground px-4 py-2.5 text-sm leading-6 text-background"
                        : "max-w-[88%] self-start rounded-2xl rounded-bl-md border border-border/70 bg-muted/60 px-4 py-2.5 text-sm leading-6 text-foreground"
                    }
                  >
                    {message.text}
                    {message.citation && (
                      <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-[#5b7fd4]">
                        <BookOpen className="size-3 shrink-0" />
                        {message.citation}
                      </p>
                    )}
                  </div>
                ))}
                {thinking && (
                  <div className="flex items-center gap-2 self-start rounded-2xl rounded-bl-md border border-border/70 bg-muted/60 px-4 py-2.5">
                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      Searching your notes…
                    </span>
                  </div>
                )}
              </div>

              <form
                onSubmit={sendMessage}
                className="flex items-center gap-2 border-t border-border/70 p-3.5"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Attach a file"
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 cursor-pointer text-muted-foreground"
                >
                  <Paperclip className="size-4" />
                </Button>
                <Input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={
                    documents.length > 0
                      ? "Ask about your notes…"
                      : "Upload a document first, then ask…"
                  }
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
            </motion.div>
          </div>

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
              Create a free account and your tutor stays trained on your
              material across every device, all term long.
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
