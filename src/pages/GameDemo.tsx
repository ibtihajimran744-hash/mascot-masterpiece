import { useState, useCallback, useRef, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { api } from "@/convex/_generated/api";
import { useAction } from "convex/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Upload,
  FileText,
  Image,
  Loader2,
  Trophy,
  ShieldAlert,
  X,
  ChevronRight,
  RefreshCw,
  CheckCircle2,
  Circle,
  CircleDot,
} from "lucide-react";
import { extractContent, type ExtractionResult } from "@/lib/ai-demo-extraction";

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="w-full overflow-hidden rounded-full bg-muted/60">
      <div
        className="h-2 rounded-full bg-primary transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function ConfidentalWarning() {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-amber-200/60 bg-amber-50/70 px-4 py-3 text-sm text-amber-900"
      role="note"
    >
      <ShieldAlert className="mt-0.5 shrink-0 size-4 text-amber-600" />
      <div className="min-w-0">
        <p className="font-medium leading-5">This is a public demo. Do not upload confidential documents.</p>
        <p className="mt-0.5 text-amber-700/80">
          Uploaded files are processed to create your game and are not stored afterwards. Please do not upload
          documents containing personal, financial, or private information.
        </p>
      </div>
    </div>
  );
}

export default function GameDemo() {
  const navigate = useNavigate();

  const [step, setStep] = useState<"upload" | "processing" | "playing" | "complete">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState("");
  const [extractResult, setExtractResult] = useState<ExtractionResult | null>(null);
  const [error, setError] = useState("");

  const [game, setGame] = useState<any>(null);
  const [questIdx, setQuestIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [totalXp, setTotalXp] = useState(0);
  const [finishedQuests, setFinishedQuests] = useState(0);

  const generateGame = useAction(api.aiGameDemo.generateGameFromContent);
  const extractImage = useAction(api.aiGameDemo.extractContentFromImage);
  // Config constants (mirrored from the backend action).
  const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".pptx", ".jpg", ".jpeg", ".png"];
  const MAX_UPLOAD_MB = 10;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [],
  );

  const handleFileSelect = useCallback(
    (e: FormEvent<HTMLInputElement>) => {
      const selectedFile = e.currentTarget.files?.[0];
      if (selectedFile) handleFile(selectedFile);
    },
    [],
  );

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setFileName(f.name);
    setError("");
    setExtractResult(null);
    setGame(null);
    setStep("upload");

    extractContent(f).then((result) => {
      setExtractResult(result);
      if (!result.success) {
        setError(result.error ?? "Failed to read the file.");
      }
    });
  }, []);

  const startGame = async () => {
    if (!extractResult) return;
    setStep("processing");
    setError("");

    if (extractResult.isImage && extractResult.imageDataUrl) {
      // Image path: first OCR to extract text, then generate the game.
      const ocrResult = await extractImage({
        imageDataUrl: extractResult.imageDataUrl,
      });
      if (!ocrResult.ok) {
        setStep("upload");
        setError(ocrResult.error ?? "OCR failed.");
        return;
      }
      const ocrText = ocrResult.text?.trim() ?? "";
      if (ocrText.length === 0) {
        setStep("upload");
        setError("No readable text could be extracted from the image.");
        return;
      }
      const genResult = await generateGame({ content: ocrText, mode: "image_ocr" });
      finishGeneration(genResult);
      return;
    }

    const rawText = extractResult.text?.trim() ?? "";
    const rawSummary = extractResult.summary?.trim() ?? "";
    const content = rawText || rawSummary || "";
    if (content.length === 0) {
      setStep("upload");
      setError("The file did not contain any readable text.");
      return;
    }

    const genResult = await generateGame({ content, mode: "text" });
    finishGeneration(genResult);
  };

  const finishGeneration = (result: any) => {
    if (!result.ok) {
      setStep("upload");
      setError(result.error ?? "Game generation failed.");
      toast.error(result.error ?? "Could not generate a game.");
      return;
    }
    setGame(result.game);
    setQuestIdx(0);
    setQIdx(0);
    setSelectedOption(null);
    setAnswered(false);
    setTotalXp(0);
    setFinishedQuests(0);
    setStep("playing");
  };

  const handleRestart = () => {
    setStep("upload");
    setFile(null);
    setFileName("");
    setExtractResult(null);
    setError("");
    setGame(null);
    setTotalXp(0);
    setFinishedQuests(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const currentQuest = game?.quests?.[questIdx];
  const currentQuestion = currentQuest?.questions?.[qIdx];
  const progressInQuest =
    currentQuest?.questions?.length ? qIdx / currentQuest.questions.length : 0;
  const overallProgress =
    game?.quests?.length
      ? finishedQuests / game.quests.length
      : 0;

  return (
    <div className="flex flex-col bg-background">
      {/* Top bar */}
      <header className="flex items-center justify-between border-b border-border/50 px-6 py-3 sm:px-8">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-2 text-muted-foreground hover:text-foreground"
          onClick={() => navigate("/")}
        >
          <X className="size-4" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-primary" />
          <span className="text-sm font-semibold tracking-tight">AI Game Demo</span>
        </div>
        <div className="w-20" />
      </header>

      <main className="mx-auto flex flex-1 items-start justify-center px-6 pb-12 pt-6 sm:px-8">
        <div className="w-full max-w-2xl">
          {/* Confidential warning */}
          <ConfidentalWarning />

          <div className="mt-6 flex flex-col gap-6">
            {/* Step 1: Upload */}
            {step === "upload" && (
              <>
                <div className="text-center sm:text-left">
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                    Turn any document into a learning game
                  </h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Upload a PDF, DOCX, PPTX, or image. We will extract the content and turn it into
                    quests and challenges.
                  </p>
                </div>

                <div className="rounded-xl border border-border/60 bg-card/50 px-4 py-3 text-xs text-muted-foreground">
                  Supported: {ACCEPTED_EXTENSIONS.join(", ")} &middot; Max {MAX_UPLOAD_MB} MB
                </div>

                {/* Drop zone */}
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className="cursor-pointer rounded-2xl border-2 border-dashed border-border/70 bg-card/40 px-6 py-12 text-center transition-colors hover:border-primary/40 hover:bg-card/60 sm:px-10"
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
                  }}
                  aria-label="Upload a document"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.pptx,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  {file ? (
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background px-4 py-3">
                        <FileText className="size-5 text-primary" />
                        <div className="min-w-0 text-left">
                          <p className="truncate text-sm font-medium">{fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {(file.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="ml-auto shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFile(null);
                            setFileName("");
                            setExtractResult(null);
                            setError("");
                          }}
                        >
                          <X className="size-4" />
                        </Button>
                      </div>
                      {extractResult?.isImage && (
                        <Badge variant="secondary">Image — will be processed with OCR</Badge>
                      )}
                      {extractResult?.text && (
                        <Badge variant="outline">Document content extracted</Badge>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3">
                      <div className="rounded-full bg-primary/10 p-3">
                        <Upload className="size-6 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Drag and drop your file here</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          or click to browse &mdash; PDF, DOCX, PPTX, JPG, JPEG, PNG
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Extraction result / error */}
                {error && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                    {error}
                  </div>
                )}

                {extractResult?.success && !extractResult.isImage && extractResult.text && (
                  <div className="rounded-xl border border-emerald-200/60 bg-emerald-50/60 px-4 py-3 text-sm">
                    <p className="font-medium text-emerald-800">
                      <CheckCircle2 className="mr-1.5 size-4 text-emerald-500" />
                      Content extracted
                    </p>
                    <p className="mt-1 text-emerald-700/80">
                      {extractResult.summary ?? `${extractResult.text.length} characters ready.`}
                    </p>
                  </div>
                )}

                {extractResult?.success && extractResult.isImage && (
                  <div className="rounded-xl border border-blue-200/60 bg-blue-50/60 px-4 py-3 text-sm">
                    <p className="font-medium text-blue-800">
                      <Image className="mr-1.5 size-4 text-blue-500" />
                      Image ready for OCR
                    </p>
                    <p className="mt-1 text-blue-700/80">
                      {extractResult.summary ?? "Sending to AI for text extraction."}
                    </p>
                  </div>
                )}

                <Button
                  type="button"
                  size="lg"
                  className="mt-2 w-full sm:w-auto"
                  disabled={!extractResult?.success || !!error}
                  onClick={startGame}
                >
                  Transform into a Game
                  <ChevronRight className="ml-2 size-4" />
                </Button>
              </>
            )}

            {/* Step 2: Processing */}
            {step === "processing" && (
              <div className="flex flex-col items-center gap-4 py-12 text-center">
                <Loader2 className="size-10 text-primary animate-spin" />
                <div>
                  <p className="text-lg font-semibold">Creating your game</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {extractResult?.isImage
                      ? "Running OCR on your image..."
                      : "Analyzing your document and generating quests..."}
                  </p>
                </div>
                <div className="w-48">
                  <ProgressBar value={40} max={100} />
                </div>
              </div>
            )}

            {/* Step 3: Playing */}
            {step === "playing" && game && currentQuest && currentQuestion && (
              <div className="flex flex-col gap-5">
                {/* Game header */}
                <Card>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Badge variant="secondary" className="mb-1">
                          Adventure
                        </Badge>
                        <CardTitle>{game.title}</CardTitle>
                        <CardDescription className="mt-1">{game.description}</CardDescription>
                      </div>
                      <div className="text-right">
                        <Trophy className="mb-1 size-5 text-amber-500" />
                        <div className="text-lg font-bold text-amber-600">{totalXp} XP</div>
                        <div className="text-xs text-muted-foreground">
                          Quest {questIdx + 1} of {game.quests.length}
                        </div>
                      </div>
                    </div>
                    <ProgressBar value={finishedQuests} max={game.quests.length} />
                  </CardHeader>
                  <CardContent className="gap-4">
                    {/* Quest progress */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>
                        {currentQuest.title} &middot; {currentQuest.difficulty}
                      </span>
                      <Badge variant={currentQuest.difficulty === "easy" ? "secondary" : "outline"}>
                        {currentQuest.difficulty}
                      </Badge>
                      <span className="ml-auto">
                        Question {qIdx + 1} of {currentQuest.questions.length}
                      </span>
                    </div>
                    <ProgressBar value={qIdx} max={currentQuest.questions.length} />

                    {/* Question */}
                    <div className="rounded-xl border border-border/60 bg-card/60 p-5">
                      <p className="text-base font-medium leading-relaxed">{currentQuestion.question}</p>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        {currentQuestion.options.map((option: string, i: number) => {
                          const isSelected = selectedOption === option;
                          let optionStyle =
                            "rounded-lg border border-border/70 bg-background px-4 py-3 text-sm font-medium transition-colors cursor-pointer hover:bg-accent/50 hover:border-primary/50";

                          if (answered) {
                            const isCorrect = option === currentQuestion.correctAnswer;
                            if (isCorrect) {
                              optionStyle +=
                                " border-emerald-500/60 bg-emerald-50/80 text-emerald-700";
                            } else if (isSelected && !isCorrect) {
                              optionStyle += " border-red-400/60 bg-red-50/70 text-red-700 line-through";
                            } else {
                              optionStyle += " opacity-50";
                            }
                          } else {
                            optionStyle += isSelected
                              ? " border-primary/70 bg-primary/10 text-primary"
                              : "";
                          }

                          return (
                            <button
                              key={i}
                              type="button"
                              className={optionStyle}
                              disabled={answered}
                              onClick={() => {
                                if (answered) return;
                                setSelectedOption(option);
                                setAnswered(true);
                                const isCorrect = option === currentQuestion.correctAnswer;
                                if (isCorrect) {
                                  setTotalXp((prev) => prev + currentQuest.xp);
                                }
                              }}
                            >
                              <div className="flex items-center gap-3">
                                <span
                                  className={`shrink-0 rounded-full bg-muted/60 px-2 py-0.5 text-xs font-mono ${
                                    answered
                                      ? option === currentQuestion.correctAnswer
                                        ? "bg-emerald-100 text-emerald-700"
                                        : isSelected && !option === currentQuestion.correctAnswer
                                          ? "bg-red-100 text-red-700"
                                          : "bg-muted/40 text-muted-foreground"
                                      : isSelected
                                        ? "bg-primary/20 text-primary"
                                        : ""
                                  }`}
                                >
                                  {String.fromCharCode(65 + i)}
                                </span>
                                <span className="text-left">{option}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Explanation */}
                      {answered && currentQuestion.explanation && (
                        <div className="mt-4 rounded-xl border border-border/60 bg-muted/40 p-4 text-sm">
                          <p className="font-medium text-muted-foreground">Explanation</p>
                          <p className="mt-1 text-foreground">{currentQuestion.explanation}</p>
                        </div>
                      )}
                    </div>

                    {/* Navigation */}
                    <div className="flex items-center justify-between gap-3">
                      {!answered ? (
                        <div className="h-9 w-24" />
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setQIdx((q) => Math.max(0, q - 1));
                              setSelectedOption(null);
                              setAnswered(false);
                            }}
                            disabled={qIdx === 0}
                          >
                            Previous
                          </Button>
                          {qIdx < currentQuest.questions.length - 1 ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setQIdx((q) => q + 1);
                                setSelectedOption(null);
                                setAnswered(false);
                              }}
                            >
                              Next question
                              <ChevronRight className="ml-2 size-4" />
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setFinishedQuests((f) => f + 1);
                                if (questIdx < game.quests.length - 1) {
                                  setQuestIdx((q) => q + 1);
                                  setQIdx(0);
                                  setSelectedOption(null);
                                  setAnswered(false);
                                } else {
                                  setStep("complete");
                                }
                              }}
                            >
                              {questIdx < game.quests.length - 1
                                ? "Next quest"
                                : "Finish adventure"}{" "}
                              <ChevronRight className="ml-2 size-4" />
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Quest selection */}
                <div className="grid gap-2 sm:grid-cols-2">
                  {game.quests.map((quest: any, i: number) => {
                    const isCurrent = i === qIdx;
                    const isDone = finishedQuests > i;
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                          isCurrent
                            ? "border-primary/60 bg-primary/5 ring-1 ring-primary/30"
                            : isDone
                              ? "border-emerald-200/60 bg-emerald-50/40"
                              : "border-border/60 bg-background hover:bg-accent/30"
                        }`}
                        onClick={() => {
                          if (i === qIdx) return;
                          setQuestIdx(i);
                          setQIdx(0);
                          setSelectedOption(null);
                          setAnswered(false);
                        }}
                        disabled={isCurrent}
                      >
                        <div className="flex items-center gap-2">
                          {isDone ? (
                            <CheckCircle2 className="size-4 text-emerald-500" />
                          ) : isCurrent ? (
                            <CircleDot className="size-4 text-primary" />
                          ) : (
                            <Circle className="size-4 text-muted-foreground" />
                          )}
                          <span className="flex-1 font-medium">{quest.title}</span>
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {quest.xp} XP
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {quest.questions.length} question{quest.questions.length !== 1 ? "s" : ""} &middot;{" "}
                          {quest.difficulty}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Step 4: Complete */}
            {step === "complete" && game && (
              <div className="flex flex-col items-center gap-5 py-6 text-center">
                <div className="rounded-full bg-amber-100 p-4">
                  <Trophy className="size-8 text-amber-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Adventure complete!</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    You completed {game.quests.length} quest{game.quests.length !== 1 ? "s" : ""}.
                  </p>
                  <div className="mt-4 rounded-xl border border-border/60 bg-card/60 px-6 py-4">
                    <div className="text-sm text-muted-foreground">Total XP earned</div>
                    <div className="text-4xl font-bold text-amber-600">{totalXp}</div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setQuestIdx(0);
                      setQIdx(0);
                      setSelectedOption(null);
                      setAnswered(false);
                      setStep("playing");
                    }}
                  >
                    <RefreshCw className="mr-1.5 size-4" />
                    Review progress
                  </Button>
                  <Button type="button" size="sm" onClick={handleRestart}>
                    Create a new game
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
