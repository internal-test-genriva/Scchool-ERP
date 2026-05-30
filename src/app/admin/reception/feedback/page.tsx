import {
  MessageSquareIcon, ThumbsUpIcon, AlertTriangleIcon, LightbulbIcon, HelpCircleIcon, StarIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import type { FeedbackStatus, FeedbackType } from "@prisma/client";
import {
  listFeedback, feedbackStats, feedbackStatuses, feedbackTypes,
} from "@/server/feedback/service";
import { formatDateTime } from "@/lib/format";
import { FeedbackForm } from "./feedback-form";
import { FeedbackRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; status?: string; type?: string };

const TYPE_VARIANT: Record<FeedbackType, "default" | "secondary" | "destructive" | "outline"> = {
  COMPLIMENT: "default",
  SUGGESTION: "secondary",
  COMPLAINT: "destructive",
  QUERY: "outline",
};

const STATUS_VARIANT: Record<FeedbackStatus, "default" | "secondary" | "outline" | "destructive"> = {
  NEW: "default",
  UNDER_REVIEW: "outline",
  RESOLVED: "secondary",
  CLOSED: "secondary",
};

export default async function FeedbackPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const status = (feedbackStatuses as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as FeedbackStatus)
    : undefined;
  const type = (feedbackTypes as readonly string[]).includes(sp.type ?? "")
    ? (sp.type as FeedbackType)
    : undefined;
  const [rows, stats] = await Promise.all([
    listFeedback({ q: sp.q, status, type }),
    feedbackStats(),
  ]);

  return (
    <>
      <PageHeader
        title="Feedback"
        description="Complaints, suggestions, compliments, queries from parents / students / visitors."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/reception", label: "Reception" },
          { label: "Feedback" },
        ]}
        actions={<FeedbackForm />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
        <StatCard label="Total" value={stats.total} icon={MessageSquareIcon} />
        <StatCard label="New" value={stats.newCount} icon={MessageSquareIcon} />
        <StatCard label="Complaints" value={stats.complaints} icon={AlertTriangleIcon} />
        <StatCard label="Suggestions" value={stats.suggestions} icon={LightbulbIcon} />
        <StatCard label="Compliments" value={stats.compliments} icon={ThumbsUpIcon} />
        <StatCard label="Queries" value={stats.queries} icon={HelpCircleIcon} />
      </div>

      {stats.avgRating > 0 ? (
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <StarIcon className="size-6 text-amber-500" />
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Average rating</p>
              <p className="text-xl font-semibold tabular-nums">{stats.avgRating.toFixed(1)} / 5</p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search by name, subject, message" />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={feedbackStatuses.map((s) => ({ value: s, label: s }))}
        />
        <FilterSelect
          param="type"
          placeholder="All types"
          options={feedbackTypes.map((s) => ({ value: s, label: s }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={MessageSquareIcon}
          title="No feedback yet"
          description="Use Log feedback to record a parent/visitor message."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((f) => (
            <Card key={f.id}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{f.name}</p>
                      {f.relation ? <Badge variant="outline" className="text-[10px]">{f.relation}</Badge> : null}
                      <Badge variant={TYPE_VARIANT[f.type]} className="text-[10px]">{f.type}</Badge>
                      <Badge variant="secondary" className="text-[10px]">{f.category}</Badge>
                      <Badge variant={STATUS_VARIANT[f.status]}>{f.status}</Badge>
                      {f.rating ? (
                        <span className="inline-flex items-center gap-0.5 text-xs text-amber-600">
                          {Array.from({ length: f.rating }).map((_, i) => <StarIcon key={i} className="size-3 fill-current" />)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(f.createdAt)}
                      {f.phone ? ` · ${f.phone}` : ""}
                      {f.email ? ` · ${f.email}` : ""}
                    </p>
                  </div>
                  <FeedbackRowActions id={f.id} status={f.status} />
                </div>

                <div>
                  <p className="text-sm font-medium">{f.subject}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{f.message}</p>
                </div>

                {f.response ? (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Response{f.respondedBy ? ` from ${f.respondedBy}` : ""}{f.respondedAt ? ` · ${formatDateTime(f.respondedAt)}` : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-900 dark:text-emerald-200">{f.response}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
