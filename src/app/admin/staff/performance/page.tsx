import { PlusIcon, TrendingUpIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { listReviews, ratingBreakdown } from "@/server/performance/service";
import { listAllStaffBrief } from "@/server/staff/service";
import { formatDate, initials } from "@/lib/format";
import { ReviewForm } from "./review-form";

export const dynamic = "force-dynamic";

const RATING_LABEL: Record<string, string> = {
  EXCEEDS: "Exceeds",
  MEETS: "Meets",
  PARTIALLY_MEETS: "Partial",
  NEEDS_IMPROVEMENT: "Needs work",
};

const RATING_COLOR: Record<string, string> = {
  EXCEEDS: "bg-emerald-500",
  MEETS: "bg-blue-500",
  PARTIALLY_MEETS: "bg-amber-500",
  NEEDS_IMPROVEMENT: "bg-rose-500",
};

export default async function PerformancePage() {
  const [reviews, staff, breakdown] = await Promise.all([
    listReviews({}),
    listAllStaffBrief(),
    ratingBreakdown(),
  ]);

  const total = Object.values(breakdown).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title="Performance"
        description={`${reviews.length} review${reviews.length === 1 ? "" : "s"} across all periods`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Performance" },
        ]}
        actions={
          <ReviewForm
            staff={staff}
            trigger={
              <Button>
                <PlusIcon className="size-4" />
                Add review
              </Button>
            }
          />
        }
      />

      <Card>
        <CardContent className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Rating distribution
          </p>
          {total === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No reviews yet. Add the first review above.
            </p>
          ) : (
            <>
              <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-muted">
                {Object.entries(breakdown).map(([key, count]) => {
                  if (count === 0) return null;
                  return (
                    <div
                      key={key}
                      className={`${RATING_COLOR[key]}`}
                      style={{ width: `${(count / total) * 100}%` }}
                    />
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {Object.entries(breakdown).map(([key, count]) => (
                  <div key={key} className="flex items-center gap-2 text-xs">
                    <span className={`inline-block size-2 rounded-full ${RATING_COLOR[key]}`} />
                    <span className="font-medium">{RATING_LABEL[key]}</span>
                    <span className="text-muted-foreground">
                      {count} ({Math.round((count / total) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {reviews.length === 0 ? (
        <EmptyState
          icon={TrendingUpIcon}
          title="No reviews yet"
          description="Use Add review to start capturing performance feedback per period."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {reviews.map((r) => {
            const name = `${r.staff.firstName} ${r.staff.lastName}`;
            const reviewerName = r.reviewer
              ? `${r.reviewer.firstName} ${r.reviewer.lastName}`
              : "—";
            return (
              <Card key={r.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        {r.staff.photoUrl ? (
                          <AvatarImage src={r.staff.photoUrl} alt={name} />
                        ) : null}
                        <AvatarFallback className="text-[10px]">
                          {initials(name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{name}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.staff.employeeNo} · {r.staff.designation}
                        </p>
                      </div>
                    </div>
                    <Badge variant="secondary">{r.period}</Badge>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <span className={`inline-block size-2 rounded-full ${RATING_COLOR[r.rating]}`} />
                    <span className="text-sm font-medium">{RATING_LABEL[r.rating]}</span>
                    <span className="text-xs text-muted-foreground">
                      · by {reviewerName} · {formatDate(r.createdAt)}
                    </span>
                  </div>

                  {r.strengths ? (
                    <div className="mt-3">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Strengths</p>
                      <p className="mt-1 text-sm">{r.strengths}</p>
                    </div>
                  ) : null}
                  {r.improvements ? (
                    <div className="mt-2">
                      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Areas to improve</p>
                      <p className="mt-1 text-sm">{r.improvements}</p>
                    </div>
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
