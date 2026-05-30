import {
  TrophyIcon, AwardIcon, ExternalLinkIcon,
} from "lucide-react";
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
  listAchievements, achievementStats, achievementCategories, achievementLevels,
} from "@/server/achievement/service";
import { listAllStudentsBrief } from "@/server/student/service";
import { formatDate, initials } from "@/lib/format";
import { AchievementForm } from "./achievement-form";
import { AchievementRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; category?: string; level?: string };

const POSITION_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  WINNER: "default",
  GOLD: "default",
  RUNNER_UP: "secondary",
  SILVER: "secondary",
  SECOND_RUNNER_UP: "outline",
  BRONZE: "outline",
  PARTICIPANT: "outline",
  HONORABLE_MENTION: "outline",
};

export default async function AchievementPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const category = (achievementCategories as readonly string[]).includes(sp.category ?? "")
    ? (sp.category as (typeof achievementCategories)[number])
    : undefined;
  const level = (achievementLevels as readonly string[]).includes(sp.level ?? "")
    ? (sp.level as (typeof achievementLevels)[number])
    : undefined;

  const [rows, stats, students] = await Promise.all([
    listAchievements({ q: sp.q, category, level }),
    achievementStats(),
    listAllStudentsBrief(),
  ]);
  const studentMap = new Map(students.map((s) => [s.id, s]));

  return (
    <>
      <PageHeader
        title="Achievement"
        description="Awards, medals, podium finishes — academic, sports, arts, leadership."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/assessment/achievement", label: "Assessment" },
          { label: "Achievement" },
        ]}
        actions={
          <AchievementForm
            students={students}
            trigger={<Button><TrophyIcon className="size-4" />New achievement</Button>}
          />
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total" value={stats.total} icon={TrophyIcon} />
        <StatCard label="School" value={stats.school} icon={AwardIcon} />
        <StatCard label="District" value={stats.district} icon={AwardIcon} />
        <StatCard label="State" value={stats.state} icon={AwardIcon} />
        <StatCard label="National" value={stats.national} icon={AwardIcon} />
        <StatCard label="International" value={stats.international} icon={AwardIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search title or organisation" />
        <FilterSelect
          param="category"
          placeholder="All categories"
          options={achievementCategories.map((c) => ({ value: c, label: c }))}
        />
        <FilterSelect
          param="level"
          placeholder="All levels"
          options={achievementLevels.map((l) => ({ value: l, label: l.replace("_", " ") }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={TrophyIcon}
          title="No achievements yet"
          description="Record an award, medal, or podium finish for any student."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((a) => {
            const s = studentMap.get(a.studentId);
            const name = s ? `${s.firstName} ${s.lastName}` : "Unknown student";
            return (
              <Card key={a.id}>
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar className="size-9">
                        {s?.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
                        <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#0a0a0a]">{name}</p>
                        <p className="text-[11px] text-[#6e655c]">{s?.admissionNo ?? "—"}</p>
                      </div>
                    </div>
                    <AchievementRowActions
                      achievement={{
                        id: a.id,
                        studentId: a.studentId,
                        title: a.title,
                        description: a.description,
                        category: a.category,
                        level: a.level,
                        position: a.position,
                        date: a.date,
                        awardedBy: a.awardedBy,
                        certificateUrl: a.certificateUrl,
                        points: a.points,
                      }}
                      students={students}
                    />
                  </div>

                  <div>
                    <p className="font-display text-base font-semibold text-[#0a0a0a]">🏆 {a.title}</p>
                    {a.description ? (
                      <p className="mt-1 line-clamp-2 text-xs text-[#6e655c]">{a.description}</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">{a.category}</Badge>
                    <Badge variant="outline" className="text-[10px]">{a.level.replace("_", " ")}</Badge>
                    {a.position ? (
                      <Badge variant={POSITION_VARIANT[a.position] ?? "outline"} className="text-[10px]">
                        {a.position.replace("_", " ")}
                      </Badge>
                    ) : null}
                    {a.points > 0 ? (
                      <Badge variant="outline" className="text-[10px]">+{a.points} pts</Badge>
                    ) : null}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#6e655c]">
                    <span>{a.awardedBy ?? "—"}</span>
                    <span>{formatDate(a.date)}</span>
                  </div>

                  {a.certificateUrl ? (
                    <Button asChild size="sm" variant="outline" className="w-full">
                      <a href={a.certificateUrl} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon className="size-3.5" /> Certificate
                      </a>
                    </Button>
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
