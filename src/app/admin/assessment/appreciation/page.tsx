import { MedalIcon, EyeIcon, EyeOffIcon, CalendarIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import {
  listAppreciations, appreciationStats, appreciationCategories,
} from "@/server/appreciation/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { formatDate, initials } from "@/lib/format";
import { AppreciationForm } from "./appreciation-form";
import { AppreciationRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; category?: string };

export default async function AppreciationPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const category = (appreciationCategories as readonly string[]).includes(sp.category ?? "")
    ? (sp.category as (typeof appreciationCategories)[number])
    : undefined;

  const [rows, stats, students] = await Promise.all([
    listAppreciations({ q: sp.q, category }),
    appreciationStats(),
    listAllStudentsBrief(),
  ]);
  const studentMap = new Map(students.map((s) => [s.id, s]));

  return (
    <>
      <PageHeader
        title="Appreciation"
        description="Positive recognitions from teachers — visible to parents when published."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/assessment/appreciation", label: "Assessment" },
          { label: "Appreciation" },
        ]}
        actions={
          <AppreciationForm
            students={students}
            trigger={<Button><MedalIcon className="size-4" />New appreciation</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total" value={stats.total} icon={MedalIcon} />
        <StatCard label="Published" value={stats.published} icon={EyeIcon} />
        <StatCard label="This month" value={stats.thisMonth} icon={CalendarIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search title or message" />
        <FilterSelect
          param="category"
          placeholder="All categories"
          options={appreciationCategories.map((c) => ({ value: c, label: c }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={MedalIcon}
          title="No appreciation notes yet"
          description="Record a kind word for any student — they'll see it on their dashboard."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((a) => {
            const s = studentMap.get(a.studentId);
            const name = s ? `${s.firstName} ${s.lastName}` : "Unknown student";
            return (
              <Card key={a.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="size-10">
                        {s?.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
                        <AvatarFallback>{initials(name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0a0a0a]">{name}</p>
                        <p className="text-[11px] text-[#6e655c]">{s?.admissionNo ?? "—"} · {formatDate(a.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px]">{a.category}</Badge>
                      {a.isPublished ? (
                        <Badge className="gap-1 text-[10px]"><EyeIcon className="size-3" />Published</Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1 text-[10px]"><EyeOffIcon className="size-3" />Hidden</Badge>
                      )}
                      <AppreciationRowActions
                        appreciation={{
                          id: a.id,
                          studentId: a.studentId,
                          givenById: a.givenById,
                          title: a.title,
                          message: a.message,
                          category: a.category,
                          date: a.date,
                          isPublished: a.isPublished,
                        }}
                        students={students}
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#ffe2cd] bg-[#fff4ec] p-3">
                    <p className="font-display text-base font-semibold text-[#c10801]">🥇 {a.title}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-[#3a3530]">{a.message}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
