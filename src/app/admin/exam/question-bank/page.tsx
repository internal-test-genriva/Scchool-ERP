import {
  HelpCircleIcon, CheckCircleIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { cn } from "@/lib/utils";
import {
  listQuestions, questionStats, questionTypes, questionDifficulties,
} from "@/server/question-bank/service";
import { db } from "@/lib/db";
import { QuestionForm } from "./question-form";
import { QuestionRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; classId?: string; subjectId?: string; type?: string; difficulty?: string };

const DIFFICULTY_CLR: Record<string, string> = {
  EASY: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  MEDIUM: "bg-amber-50 text-amber-700 ring-amber-200",
  HARD: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default async function QuestionBankPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const type = (questionTypes as readonly string[]).includes(sp.type ?? "")
    ? (sp.type as (typeof questionTypes)[number])
    : undefined;
  const difficulty = (questionDifficulties as readonly string[]).includes(sp.difficulty ?? "")
    ? (sp.difficulty as (typeof questionDifficulties)[number])
    : undefined;

  const [rows, stats, classes, subjects] = await Promise.all([
    listQuestions({ q: sp.q, classId: sp.classId, subjectId: sp.subjectId, type, difficulty }),
    questionStats(),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    db.subject.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <>
      <PageHeader
        title="Question Bank"
        description="Reusable repository — by class, subject, type, difficulty. Pull into tests with a click."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/exam/question-bank", label: "Exam" },
          { label: "Question Bank" },
        ]}
        actions={
          <QuestionForm
            classes={classes}
            subjects={subjects}
            trigger={<Button><HelpCircleIcon className="size-4" />New question</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon={HelpCircleIcon} />
        <StatCard label="MCQ" value={stats.mcq} icon={CheckCircleIcon} />
        <StatCard label="Easy" value={stats.easy} icon={CheckCircleIcon} />
        <StatCard label="Medium" value={stats.medium} icon={CheckCircleIcon} />
        <StatCard label="Hard" value={stats.hard} icon={CheckCircleIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search text, tags, chapter" />
        <FilterSelect
          param="classId"
          placeholder="All classes"
          options={classes.map((c) => ({ value: c.id, label: c.name }))}
        />
        <FilterSelect
          param="subjectId"
          placeholder="All subjects"
          options={subjects.map((s) => ({ value: s.id, label: s.name }))}
        />
        <FilterSelect
          param="type"
          placeholder="All types"
          options={questionTypes.map((t) => ({ value: t, label: t.replace("_", " ") }))}
        />
        <FilterSelect
          param="difficulty"
          placeholder="All difficulties"
          options={questionDifficulties.map((d) => ({ value: d, label: d }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={HelpCircleIcon}
          title="No questions yet"
          description="Add your first question — it becomes available for any test."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((q) => {
            const cls = classes.find((c) => c.id === q.classId);
            const sub = subjects.find((s) => s.id === q.subjectId);
            let choices: string[] = [];
            try {
              choices = q.choicesJson ? (JSON.parse(q.choicesJson) as string[]) : [];
            } catch { /* ignore */ }
            return (
              <Card key={q.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px]">{q.type.replace("_", " ")}</Badge>
                      <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] ring-1", DIFFICULTY_CLR[q.difficulty])}>
                        {q.difficulty}
                      </span>
                      <Badge variant="outline" className="text-[10px]">{q.marks} mark{q.marks === 1 ? "" : "s"}</Badge>
                      {q.chapter ? <Badge variant="outline" className="text-[10px]">{q.chapter}</Badge> : null}
                      {cls ? <Badge variant="outline" className="text-[10px]">{cls.name}</Badge> : null}
                      {sub ? <Badge variant="outline" className="text-[10px]">{sub.name}</Badge> : null}
                    </div>
                    <QuestionRowActions
                      question={{
                        id: q.id,
                        classId: q.classId,
                        subjectId: q.subjectId,
                        chapter: q.chapter,
                        type: q.type,
                        difficulty: q.difficulty,
                        text: q.text,
                        marks: q.marks,
                        choicesJson: q.choicesJson,
                        correctAnswer: q.correctAnswer,
                        explanation: q.explanation,
                        modelAnswer: q.modelAnswer,
                        tags: q.tags,
                      }}
                      classes={classes}
                      subjects={subjects}
                    />
                  </div>

                  <p className="whitespace-pre-wrap text-sm text-[#0a0a0a]">{q.text}</p>

                  {choices.length > 0 ? (
                    <ol className="space-y-1 text-xs text-[#3a3530]" type="A">
                      {choices.map((c, i) => {
                        const letter = String.fromCharCode(65 + i);
                        const isCorrect = q.correctAnswer?.split(",").map((x) => x.trim()).includes(letter);
                        return (
                          <li
                            key={i}
                            className={cn(
                              "flex items-start gap-2 rounded-md border px-2 py-1.5",
                              isCorrect ? "border-emerald-200 bg-emerald-50" : "border-[#e6dfd3] bg-white",
                            )}
                          >
                            <span className="font-mono text-[10px] font-semibold text-[#6e655c]">{letter}.</span>
                            <span>{c}</span>
                            {isCorrect ? <span className="ml-auto text-emerald-700">✓</span> : null}
                          </li>
                        );
                      })}
                    </ol>
                  ) : q.correctAnswer ? (
                    <p className="rounded-md bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700">
                      Answer: <strong>{q.correctAnswer}</strong>
                    </p>
                  ) : null}

                  {q.explanation ? (
                    <details className="text-xs text-[#6e655c]">
                      <summary className="cursor-pointer font-medium">Explanation</summary>
                      <p className="mt-1 whitespace-pre-wrap">{q.explanation}</p>
                    </details>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
