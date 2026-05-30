"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createQuestionAction, updateQuestionAction } from "./actions";

type Opt = { id: string; name: string };

export type QuestionFormValues = {
  id?: string;
  classId?: string | null;
  subjectId?: string | null;
  chapter?: string | null;
  type?: string;
  difficulty?: string;
  text?: string;
  marks?: number;
  choicesJson?: string | null;
  correctAnswer?: string | null;
  explanation?: string | null;
  modelAnswer?: string | null;
  tags?: string | null;
};

const NONE = "__none__";

function parseChoices(json: string | null | undefined): string[] {
  if (!json) return ["", "", "", ""];
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr : ["", "", "", ""];
  } catch { return ["", "", "", ""]; }
}

export function QuestionForm({
  question, classes, subjects, trigger,
}: {
  question?: QuestionFormValues;
  classes: Opt[];
  subjects: Opt[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = question?.id ? "edit" : "create";

  const [type, setType] = useState(question?.type ?? "MCQ");
  const [difficulty, setDifficulty] = useState(question?.difficulty ?? "MEDIUM");
  const [classId, setClassId] = useState(question?.classId ?? NONE);
  const [subjectId, setSubjectId] = useState(question?.subjectId ?? NONE);
  const [choices, setChoices] = useState<string[]>(parseChoices(question?.choicesJson));
  const [correctAnswer, setCorrectAnswer] = useState(question?.correctAnswer ?? "");

  function updateChoice(i: number, val: string) {
    setChoices((c) => c.map((v, idx) => (idx === i ? val : v)));
  }
  function addChoice() {
    setChoices((c) => [...c, ""]);
  }
  function removeChoice(i: number) {
    setChoices((c) => c.filter((_, idx) => idx !== i));
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("type", type);
    fd.set("difficulty", difficulty);
    if (classId !== NONE) fd.set("classId", classId);
    if (subjectId !== NONE) fd.set("subjectId", subjectId);

    if (type === "MCQ") {
      const filtered = choices.filter((c) => c.trim());
      fd.set("choicesJson", JSON.stringify(filtered));
      fd.set("correctAnswer", correctAnswer);
    } else if (type === "TRUE_FALSE") {
      fd.set("correctAnswer", correctAnswer || "true");
    }

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createQuestionAction(fd)
          : await updateQuestionAction(question!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Question added" : "Updated");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "Add question" : "Edit question"}</SheetTitle>
          <SheetDescription>For MCQ: list choices, then mark the correct ones (A, B, …).</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "MCQ")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MCQ">MCQ</SelectItem>
                  <SelectItem value="TRUE_FALSE">True / False</SelectItem>
                  <SelectItem value="SHORT_ANSWER">Short answer</SelectItem>
                  <SelectItem value="LONG_ANSWER">Long answer</SelectItem>
                  <SelectItem value="FILL_BLANK">Fill in blank</SelectItem>
                  <SelectItem value="MATCH_FOLLOWING">Match following</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={(v) => setDifficulty(v ?? "MEDIUM")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EASY">Easy</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HARD">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Marks</Label>
              <Input name="marks" type="number" min={1} max={100} defaultValue={question?.marks ?? 1} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Class</Label>
              <Select value={classId} onValueChange={(v) => setClassId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {classes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v ?? NONE)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>—</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Chapter</Label>
              <Input name="chapter" defaultValue={question?.chapter ?? ""} placeholder="e.g. Algebra" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Question text</Label>
            <Textarea name="text" rows={4} defaultValue={question?.text ?? ""} required placeholder="What is 2 + 2?" />
          </div>

          {type === "MCQ" ? (
            <div className="space-y-2">
              <Label>Choices (mark correct in answer field)</Label>
              {choices.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-center text-xs font-mono text-[#6e655c]">{String.fromCharCode(65 + i)}.</span>
                  <Input value={c} onChange={(e) => updateChoice(i, e.target.value)} placeholder={`Choice ${i + 1}`} />
                  {choices.length > 2 ? (
                    <Button type="button" size="sm" variant="ghost" onClick={() => removeChoice(i)}>×</Button>
                  ) : null}
                </div>
              ))}
              <Button type="button" size="sm" variant="outline" onClick={addChoice}>+ Choice</Button>
              <div className="space-y-1.5">
                <Label>Correct answer (e.g. A, or A,C for multi)</Label>
                <Input value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value.toUpperCase())} required placeholder="A" />
              </div>
            </div>
          ) : type === "TRUE_FALSE" ? (
            <div className="space-y-1.5">
              <Label>Correct answer</Label>
              <Select value={correctAnswer || "true"} onValueChange={(v) => setCorrectAnswer(v ?? "true")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">True</SelectItem>
                  <SelectItem value="false">False</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Model answer</Label>
              <Textarea name="modelAnswer" rows={4} defaultValue={question?.modelAnswer ?? ""} />
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Explanation</Label>
            <Textarea name="explanation" rows={2} defaultValue={question?.explanation ?? ""} placeholder="Optional — shown after submission" />
          </div>

          <div className="space-y-1.5">
            <Label>Tags</Label>
            <Input name="tags" defaultValue={question?.tags ?? ""} placeholder="comma, separated" />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Add" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
