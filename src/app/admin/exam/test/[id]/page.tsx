import { notFound } from "next/navigation";
import { ListChecksIcon, ClockIcon, HelpCircleIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";
import { getTest } from "@/server/test/service";
import { listQuestions } from "@/server/question-bank/service";
import { db } from "@/lib/db";
import { TestForm } from "../test-form";
import { QuestionPicker } from "./question-picker";
import { RemoveQuestionButton } from "./remove-question";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";

export const dynamic = "force-dynamic";

const DIFFICULTY_CLR: Record<string, string> = {
  EASY: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  MEDIUM: "bg-amber-50 text-amber-700 ring-amber-200",
  HARD: "bg-rose-50 text-rose-700 ring-rose-200",
};

export default async function TestDetailPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const activeYear = await getActiveAcademicYear();
  const [test, allQuestions, classes, sections, subjects] = await Promise.all([
    getTest(id),
    listQuestions(),
    db.class.findMany({ orderBy: { rank: "asc" } }),
    activeYear ? listSectionsBriefForYear(activeYear.id) : Promise.resolve([]),
    db.subject.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!test) notFound();

  const usedIds = new Set(test.questions.map((q) => q.questionId));
  const availableQuestions = allQuestions.filter((q) => !usedIds.has(q.id));

  return (
    <>
      <PageHeader
        title={test.title}
        description={`${test.kind.replace("_", " ")} · ${test.durationMin} min · ${test.totalMarks} marks`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/exam/test", label: "Test" },
          { label: test.title },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <QuestionPicker
              testId={test.id}
              availableQuestions={availableQuestions.map((q) => ({
                id: q.id,
                text: q.text,
                type: q.type,
                difficulty: q.difficulty,
                marks: q.marks,
                chapter: q.chapter,
              }))}
              trigger={<Button>+ Add questions</Button>}
            />
            <TestForm
              test={test}
              classes={classes}
              sections={sections}
              subjects={subjects}
              trigger={<Button variant="outline">Edit test</Button>}
            />
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{test.status.replace("_", " ")}</Badge>
        <Badge variant="outline" className="gap-1">
          <ListChecksIcon className="size-3" /> {test.questions.length} questions
        </Badge>
        <Badge variant="outline" className="gap-1">
          <ClockIcon className="size-3" /> {test.durationMin} min
        </Badge>
        <Badge variant="outline">{test.totalMarks} total marks</Badge>
        {test.passMarks > 0 ? <Badge variant="outline">Pass at {test.passMarks}</Badge> : null}
        {test.randomizeOrder ? <Badge variant="outline">Randomized</Badge> : null}
        <Badge variant="outline">{test.attemptLimit} attempt{test.attemptLimit === 1 ? "" : "s"}</Badge>
      </div>

      {test.instructions ? (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6e655c]">Instructions</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-[#3a3530]">{test.instructions}</p>
          </CardContent>
        </Card>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Questions in this test</h2>
        {test.questions.length === 0 ? (
          <EmptyState
            icon={HelpCircleIcon}
            title="No questions added"
            description="Pick from the question bank to compose this test."
          />
        ) : (
          <div className="space-y-2">
            {test.questions.map((tq, i) => {
              const q = tq.question;
              let choices: string[] = [];
              try {
                choices = q.choicesJson ? (JSON.parse(q.choicesJson) as string[]) : [];
              } catch { /* */ }
              return (
                <Card key={tq.id}>
                  <CardContent className="space-y-2 p-4">
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#fff4ec] text-brand-600 text-xs font-semibold ring-1 ring-brand-100 tabular-nums">
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="secondary" className="text-[10px]">{q.type.replace("_", " ")}</Badge>
                          <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] ring-1", DIFFICULTY_CLR[q.difficulty])}>
                            {q.difficulty}
                          </span>
                          <Badge variant="outline" className="text-[10px]">{tq.marks} mark{tq.marks === 1 ? "" : "s"}</Badge>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-[#0a0a0a]">{q.text}</p>
                        {choices.length > 0 ? (
                          <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-xs text-[#3a3530]" type="A">
                            {choices.map((c, ci) => (
                              <li key={ci}>{c}</li>
                            ))}
                          </ol>
                        ) : null}
                      </div>
                      <RemoveQuestionButton testId={test.id} questionId={tq.questionId} />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
