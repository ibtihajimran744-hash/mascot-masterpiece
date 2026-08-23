import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  BookOpen,
  Plus,
  Send,
  BarChart3,
  ChevronLeft,
  Users,
  Clock,
  FileQuestion,
  CheckCircle2,
} from "lucide-react";
import { Link } from "react-router";

type View = "classes" | "quizzes" | "create" | "results";

export default function TeacherWorkspace() {
  const [view, setView] = useState<View>("classes");
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);

  const teacherProfile = useQuery(api.academics.getTeacherProfile);
  const classes = useQuery(api.academics.getTeacherClasses);

  if (teacherProfile === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-pulse text-sm text-muted-foreground">
          Loading…
        </div>
      </div>
    );
  }

  if (!teacherProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-5">
        <div className="max-w-md text-center">
          <BookOpen className="mx-auto size-10 text-muted-foreground" />
          <h1 className="mt-4 text-xl font-bold">No teacher profile found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Contact your school administrator to set up your teacher account.
          </p>
          <Link to="/app" className="mt-4 inline-block">
            <Button variant="outline">Go to Student App</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9fc]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link
              to="/app"
              className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
            >
              <ChevronLeft className="size-4" />
              Zorbi
            </Link>
            <span className="text-slate-300">|</span>
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-[#5b7fd4]" />
              <span className="text-sm font-semibold text-slate-900">
                Teacher Workspace
              </span>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {teacherProfile.name ?? "Teacher"} ·{" "}
            {teacherProfile.schoolName ?? "School"}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-6 flex gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200/60">
          {(
            [
              { key: "classes", label: "My Classes", icon: Users },
              { key: "quizzes", label: "Quizzes", icon: FileQuestion },
              { key: "create", label: "Create Quiz", icon: Plus },
              { key: "results", label: "Results", icon: BarChart3 },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setView(key);
                if (key === "create") setSelectedQuizId(null);
              }}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
                view === key
                  ? "bg-[#5b7fd4] text-white shadow-sm"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
              }`}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>

        {view === "classes" && (
          <ClassesView
            classes={classes}
            onSelectClass={(id) => {
              setSelectedClassId(id);
              setView("quizzes");
            }}
          />
        )}
        {view === "quizzes" && (
          <QuizzesView
            classId={selectedClassId}
            onSelectQuiz={(id) => {
              setSelectedQuizId(id);
              setView("results");
            }}
            onCreateQuiz={() => setView("create")}
          />
        )}
        {view === "create" && (
          <CreateQuizView
            classId={selectedClassId}
            classes={classes}
            onCreated={() => setView("quizzes")}
          />
        )}
        {view === "results" && (
          <ResultsView
            quizId={selectedQuizId}
            onBack={() => setView("quizzes")}
          />
        )}
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-views                                                           */
/* ------------------------------------------------------------------ */

function ClassesView({
  classes,
  onSelectClass,
}: {
  classes: any[] | undefined;
  onSelectClass: (id: string) => void;
}) {
  if (!classes) {
    return (
      <div className="animate-pulse rounded-2xl bg-white p-6 text-sm text-muted-foreground shadow-sm">
        Loading classes…
      </div>
    );
  }
  if (classes.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
        <Users className="mx-auto size-8 text-muted-foreground" />
        <h3 className="mt-3 text-sm font-semibold">No classes assigned</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Ask your school administrator to assign you to a class.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {classes.map((cls: any) => (
        <button
          key={cls._id}
          type="button"
          onClick={() => onSelectClass(cls._id)}
          className="group rounded-2xl bg-white p-5 text-left shadow-sm ring-1 ring-slate-200/60 transition-all hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-[#5b7fd4]/10 text-[#5b7fd4]">
              <BookOpen className="size-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{cls.name}</div>
              <div className="text-xs text-muted-foreground">{cls.grade}</div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="size-3" />
              {cls.memberCount ?? 0} students
            </span>
            <span className="flex items-center gap-1">
              <FileQuestion className="size-3" />
              {cls.quizCount ?? 0} quizzes
            </span>
          </div>
        </button>
      ))}
    </div>
  );
}

function QuizzesView({
  classId,
  onSelectQuiz,
  onCreateQuiz,
}: {
  classId: string | null;
  onSelectQuiz: (id: string) => void;
  onCreateQuiz: () => void;
}) {
  const quizzes = useQuery(
    api.quizzes.listQuizzes,
    classId ? { classId: classId as any } : "skip",
  );

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">
          {classId ? "Class Quizzes" : "Select a class from the Classes tab first"}
        </h2>
        {classId && (
          <Button
            size="sm"
            onClick={onCreateQuiz}
            className="bg-[#5b7fd4] hover:bg-[#4a6fd6]"
          >
            <Plus className="mr-1.5 size-4" />
            New Quiz
          </Button>
        )}
      </div>
      {!quizzes ? (
        <div className="animate-pulse rounded-2xl bg-white p-6 text-sm text-muted-foreground shadow-sm">
          Loading quizzes…
        </div>
      ) : quizzes.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <FileQuestion className="mx-auto size-8 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold">No quizzes yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Create your first quiz for this class.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz: any) => (
            <div
              key={quiz._id}
              className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200/60"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {quiz.title}
                </div>
                <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{quiz.subject}</span>
                  <span>{quiz.questionCount} questions</span>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    {quiz.timeLimitMin} min
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      quiz.status === "published"
                        ? "bg-emerald-100 text-emerald-700"
                        : quiz.status === "draft"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {quiz.status}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                {quiz.status === "published" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onSelectQuiz(quiz._id)}
                  >
                    <BarChart3 className="mr-1 size-3" />
                    Results
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CreateQuizView({
  classId,
  classes,
  onCreated,
}: {
  classId: string | null;
  classes: any[] | undefined;
  onCreated: () => void;
}) {
  const upsertQuiz = useMutation(api.quizzes.upsertQuiz);
  const publishQuiz = useMutation(api.quizzes.publishQuiz);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Mathematics");
  const [selectedClass, setSelectedClass] = useState(classId ?? "");
  const [timeLimit, setTimeLimit] = useState(10);
  const [questions, setQuestions] = useState<
    { question: string; options: string[]; correctIndex: number }[]
  >([{ question: "", options: ["", "", "", ""], correctIndex: 0 }]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const addQuestion = () => {
    setQuestions([
      ...questions,
      { question: "", options: ["", "", "", ""], correctIndex: 0 },
    ]);
  };

  const updateQuestion = (idx: number, field: string, value: any) => {
    const next = [...questions];
    if (field === "question") {
      next[idx] = { ...next[idx], question: value };
    } else if (field === "correctIndex") {
      next[idx] = { ...next[idx], correctIndex: value };
    } else if (field.startsWith("option-")) {
      const oi = parseInt(field.split("-")[1]);
      const opts = [...next[idx].options];
      opts[oi] = value;
      next[idx] = { ...next[idx], options: opts };
    }
    setQuestions(next);
  };

  const removeQuestion = (idx: number) => {
    if (questions.length <= 1) return;
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const handleSave = async (publish: boolean) => {
    if (!selectedClass) {
      setMessage("Select a class first.");
      return;
    }
    if (!title.trim()) {
      setMessage("Enter a quiz title.");
      return;
    }
    const validQuestions = questions.filter(
      (q) => q.question.trim() && q.options.every((o) => o.trim()),
    );
    if (validQuestions.length === 0) {
      setMessage("Add at least one complete question.");
      return;
    }
    setSaving(true);
    try {
      const quizId = await upsertQuiz({
        classId: selectedClass as any,
        subject,
        title: title.trim(),
        timeLimitMin: timeLimit,
        showExplanations: true,
        questions: validQuestions.map((q) => ({
          question: q.question,
          type: "mcq" as const,
          options: q.options,
          correctIndex: q.correctIndex,
          difficulty: "Medium" as const,
        })),
      });
      if (publish) {
        await publishQuiz({ quizId: quizId as any });
      }
      setMessage(publish ? "Quiz created and published!" : "Quiz saved as draft.");
      setTimeout(() => onCreated(), 1000);
    } catch (e: any) {
      setMessage(e.message ?? "Failed to save quiz.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="mb-4 text-lg font-bold text-slate-900">Create Quiz</h2>

      {message && (
        <div
          className={`mb-4 rounded-lg p-3 text-sm ${
            message.includes("Failed") || message.includes("Select") || message.includes("Add")
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {message}
        </div>
      )}

      <div className="space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Class
          </label>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#5b7fd4] focus:outline-none"
          >
            <option value="">Select a class…</option>
            {classes?.map((c: any) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.grade})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            Title
          </label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Chapter 5 Review Quiz"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#5b7fd4] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#5b7fd4] focus:outline-none"
            >
              {[
                "Mathematics",
                "Physics",
                "Chemistry",
                "Biology",
                "English",
                "Computer Science",
                "History",
                "Geography",
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Time Limit (min)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={timeLimit}
              onChange={(e) => setTimeLimit(parseInt(e.target.value) || 10)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#5b7fd4] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-700">Questions</h3>
            <Button type="button" size="sm" variant="outline" onClick={addQuestion}>
              <Plus className="mr-1 size-3" />
              Add Question
            </Button>
          </div>

          {questions.map((q, qi) => (
            <div
              key={qi}
              className="rounded-xl border border-slate-100 bg-slate-50/50 p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400">Q{qi + 1}</span>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeQuestion(qi)}
                    className="text-xs text-red-400 hover:text-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                value={q.question}
                onChange={(e) => updateQuestion(qi, "question", e.target.value)}
                placeholder="Enter your question…"
                className="mb-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#5b7fd4] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                {q.options.map((opt, oi) => (
                  <label
                    key={oi}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-all ${
                      q.correctIndex === oi
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`correct-${qi}`}
                      checked={q.correctIndex === oi}
                      onChange={() => updateQuestion(qi, "correctIndex", oi)}
                      className="accent-emerald-600"
                    />
                    <input
                      value={opt}
                      onChange={(e) =>
                        updateQuestion(qi, `option-${oi}`, e.target.value)
                      }
                      placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                      className="min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            onClick={() => handleSave(false)}
            disabled={saving}
            variant="outline"
            className="flex-1"
          >
            Save Draft
          </Button>
          <Button
            onClick={() => handleSave(true)}
            disabled={saving}
            className="flex-1 bg-[#5b7fd4] hover:bg-[#4a6fd6]"
          >
            <Send className="mr-1.5 size-4" />
            {saving ? "Saving…" : "Publish & Assign"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ResultsView({
  quizId,
  onBack,
}: {
  quizId: string | null;
  onBack: () => void;
}) {
  const results = useQuery(
    api.quizzes.quizResults,
    quizId ? { quizId: quizId as any } : "skip",
  );

  if (!quizId) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
        <BarChart3 className="mx-auto size-8 text-muted-foreground" />
        <h3 className="mt-3 text-sm font-semibold">Select a quiz to view results</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ChevronLeft className="size-4" />
          Back
        </Button>
        <h2 className="text-lg font-bold text-slate-900">Quiz Results</h2>
      </div>

      {!results ? (
        <div className="animate-pulse rounded-2xl bg-white p-6 text-sm text-muted-foreground shadow-sm">
          Loading results…
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <CheckCircle2 className="mx-auto size-8 text-muted-foreground" />
          <h3 className="mt-3 text-sm font-semibold">No submissions yet</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Students will appear here after they submit their quiz.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/60">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold text-slate-500">
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="px-4 py-3">XP Earned</th>
                  <th className="px-4 py-3">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r: any) => (
                  <tr
                    key={r._id}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {r.studentName}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {r.score}/{r.total}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
                          (r.accuracy ?? 0) >= 70
                            ? "bg-emerald-100 text-emerald-700"
                            : (r.accuracy ?? 0) >= 40
                              ? "bg-amber-100 text-amber-700"
                              : "bg-red-100 text-red-700"
                        }`}
                      >
                        <CheckCircle2 className="size-3" />
                        {r.accuracy ?? 0}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">+{r.xpEarned ?? 0} XP</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {r.completedAt
                        ? new Date(r.completedAt).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
