import Link from "next/link";
import { UserMinusIcon, ExternalLinkIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listLeftStaff, EXIT_CHECKLIST_ITEMS } from "@/server/separation/service";
import { formatDate, formatINR, initials } from "@/lib/format";
import { ReactivateButton } from "./reactivate-button";

export const dynamic = "force-dynamic";

type Search = { q?: string };

const REASON_LABEL: Record<string, string> = {
  RESIGNATION:     "Resignation",
  TERMINATION:     "Termination",
  RETIREMENT:      "Retirement",
  END_OF_CONTRACT: "End of contract",
  OTHER:           "Other",
};

function checklistProgress(checklist: unknown): { done: number; total: number } {
  const total = EXIT_CHECKLIST_ITEMS.length;
  if (!checklist || typeof checklist !== "object") return { done: 0, total };
  const obj = checklist as Record<string, unknown>;
  const done = EXIT_CHECKLIST_ITEMS.filter((i) => Boolean(obj[i.key])).length;
  return { done, total };
}

export default async function LeftStaffPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const rows = await listLeftStaff({ q: sp.q });

  return (
    <>
      <PageHeader
        title="Left employees"
        description="Separated staff. Click a row to view their archived profile or reactivate."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Left" },
        ]}
      />

      <SearchInput placeholder="Search by name or employee no" />

      {rows.length === 0 ? (
        <EmptyState
          icon={UserMinusIcon}
          title="No separated staff"
          description="When someone leaves, separate them from their profile — they'll show up here with their exit details."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Staff</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Last day</TableHead>
                <TableHead>Final settlement</TableHead>
                <TableHead>Exit checklist</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => {
                const name = `${s.firstName} ${s.lastName}`;
                const p = checklistProgress(s.exitChecklist);
                const reason = s.separationReason ?? null;
                return (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {s.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.employeeNo}
                            {s.department?.name ? ` · ${s.department.name}` : ""}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {reason ? <Badge variant="secondary">{REASON_LABEL[reason] ?? reason}</Badge> : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{formatDate(s.separationDate ?? s.leftDate)}</TableCell>
                    <TableCell className="tabular-nums">{s.finalSettlementPaise > 0 ? formatINR(s.finalSettlementPaise) : "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <div
                            className={p.done === p.total ? "h-full bg-emerald-500" : "h-full bg-amber-500"}
                            style={{ width: `${(p.done / p.total) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums text-muted-foreground">{p.done}/{p.total}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <ReactivateButton staffId={s.id} staffName={name} />
                        <Link
                          href={`/admin/staff/${s.id}`}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-xs font-medium hover:bg-muted"
                        >
                          Profile <ExternalLinkIcon className="size-3" />
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
