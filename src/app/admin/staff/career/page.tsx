import { PlusIcon, TrendingUpIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import { listCareerEvents, CAREER_TYPES } from "@/server/career/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { formatDate, initials } from "@/lib/format";
import type { CareerEventType } from "@prisma/client";
import { CareerForm } from "./career-form";
import { DeleteCareerEventButton } from "./delete-button";

export const dynamic = "force-dynamic";

type Search = { type?: string; q?: string };

const TYPE_LABEL: Record<string, string> = {
  JOIN: "Joined",
  PROMOTION: "Promotion",
  INCREMENT: "Increment",
  TRANSFER: "Transfer",
  ROLE_CHANGE: "Role change",
  SEPARATION: "Separation",
  OTHER: "Other",
};

const TYPE_COLOR: Record<string, string> = {
  JOIN:        "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  PROMOTION:   "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  INCREMENT:   "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  TRANSFER:    "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  ROLE_CHANGE: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  SEPARATION:  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  OTHER:       "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300",
};

export default async function CareerPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const validType = (CAREER_TYPES as readonly string[]).includes(sp.type ?? "")
    ? (sp.type as CareerEventType)
    : undefined;

  const [events, staff] = await Promise.all([
    listCareerEvents({ type: validType, q: sp.q }),
    listAllStaffBrief(),
  ]);

  return (
    <>
      <PageHeader
        title="Career events"
        description="Promotions, increments, transfers — a timeline per staff."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Career" },
        ]}
        actions={
          <CareerForm
            staff={staff}
            trigger={<Button><PlusIcon className="size-4" />New event</Button>}
          />
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput placeholder="Search by staff name or notes" />
        <FilterSelect
          param="type"
          placeholder="All types"
          options={CAREER_TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] ?? t }))}
        />
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={TrendingUpIcon}
          title="No career events yet"
          description="Record promotions, increments, transfers etc. They show up on each staff member's profile too."
        />
      ) : (
        <ol className="relative space-y-3 border-l border-border pl-6">
          {events.map((e) => {
            const name = `${e.staff.firstName} ${e.staff.lastName}`;
            return (
              <li key={e.id} className="relative">
                <span className="absolute -left-[29px] mt-3 flex size-3 items-center justify-center rounded-full border border-border bg-card">
                  <span className="size-1.5 rounded-full bg-foreground" />
                </span>
                <div className="rounded-lg border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        {e.staff.photoUrl ? <AvatarImage src={e.staff.photoUrl} alt={name} /> : null}
                        <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">{e.staff.employeeNo} · {e.staff.designation}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${TYPE_COLOR[e.type]}`}>
                        {TYPE_LABEL[e.type] ?? e.type}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">{formatDate(e.effectiveDate)}</span>
                      <DeleteCareerEventButton id={e.id} staffId={e.staff.id} label={TYPE_LABEL[e.type] ?? e.type} />
                    </div>
                  </div>
                  {(e.fromValue || e.toValue) ? (
                    <p className="mt-3 text-sm">
                      <span className="text-muted-foreground">{e.fromValue ?? "—"}</span>
                      <span className="mx-2 text-muted-foreground">→</span>
                      <span className="font-medium">{e.toValue ?? "—"}</span>
                    </p>
                  ) : null}
                  {e.notes ? (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{e.notes}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
