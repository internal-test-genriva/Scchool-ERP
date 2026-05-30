import Link from "next/link";
import { PencilIcon, PalmtreeIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { cn } from "@/lib/utils";
import { listLeaveTypes } from "@/server/leave-type/service";
import { RuleForm } from "./rule-form";

export const dynamic = "force-dynamic";

const COLOR_BG: Record<string, string> = {
  blue:    "bg-blue-500",
  emerald: "bg-emerald-500",
  amber:   "bg-amber-500",
  rose:    "bg-rose-500",
  violet:  "bg-violet-500",
  cyan:    "bg-cyan-500",
  pink:    "bg-pink-500",
};

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold">{value}</p>
    </div>
  );
}

export default async function LeaveRulesPage() {
  const types = await listLeaveTypes();

  return (
    <>
      <PageHeader
        title="Leave rules"
        description="Per-type policy: limits, notice, carry-forward, and approval flags."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { href: "/admin/staff/leave", label: "Leave" },
          { label: "Rules" },
        ]}
      />

      {types.length === 0 ? (
        <EmptyState
          icon={PalmtreeIcon}
          title="No leave types yet"
          description="Create leave types first, then come back to configure rules per type."
          action={
            <Button asChild>
              <Link href="/admin/staff/leave/types">Manage types</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {types.map((t) => (
            <Card key={t.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className={cn("inline-block size-3 rounded-full", COLOR_BG[t.color] ?? "bg-zinc-500")} />
                    <div>
                      <p className="text-sm font-semibold">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.code} · {t.isPaid ? "Paid" : "Unpaid"}</p>
                    </div>
                  </div>
                  <RuleForm
                    leaveTypeId={t.id}
                    leaveTypeName={t.name}
                    rule={t.rule}
                    trigger={
                      <Button size="sm" variant="outline">
                        <PencilIcon className="size-3.5" />
                        {t.rule ? "Edit rule" : "Set rule"}
                      </Button>
                    }
                  />
                </div>

                {t.rule ? (
                  <>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <Stat label="Max / year" value={t.rule.maxYearly} />
                      <Stat label="Max consec." value={t.rule.maxConsecutive} />
                      <Stat label="Notice" value={`${t.rule.minNoticeDays} d`} />
                      <Stat label="Carry-fwd" value={t.rule.carryForwardLimit} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {t.rule.sandwichRule ? <Badge variant="secondary">Sandwich</Badge> : null}
                      {t.rule.autoApprove ? <Badge variant="secondary">Auto-approve</Badge> : null}
                      {t.rule.restrictedDuringProbation ? <Badge variant="secondary">No probation</Badge> : null}
                      {t.rule.allowNegativeBalance ? <Badge variant="secondary">Allow negative</Badge> : null}
                    </div>
                  </>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    No rule configured. Defaults apply (12/yr, 7 consecutive, no notice).
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
