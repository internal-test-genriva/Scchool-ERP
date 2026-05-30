import { WalletIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { listAllBalances } from "@/server/leave-balance/service";
import { listLeaveTypes } from "@/server/leave-type/service";
import { initials } from "@/lib/format";
import { YearPicker } from "../assign/year-picker";

export const dynamic = "force-dynamic";

type Search = { year?: string };

const COLOR_TEXT: Record<string, string> = {
  blue:    "text-blue-700 dark:text-blue-300",
  emerald: "text-emerald-700 dark:text-emerald-300",
  amber:   "text-amber-700 dark:text-amber-300",
  rose:    "text-rose-700 dark:text-rose-300",
  violet:  "text-violet-700 dark:text-violet-300",
  cyan:    "text-cyan-700 dark:text-cyan-300",
  pink:    "text-pink-700 dark:text-pink-300",
};

export default async function BalancePage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const year = Number(sp.year) || new Date().getFullYear();

  const [rows, types] = await Promise.all([
    listAllBalances(year),
    listLeaveTypes({ activeOnly: true }),
  ]);

  return (
    <>
      <PageHeader
        title="Leave balances"
        description={`Live ledger of allocated, taken, pending, available — for ${year}.`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { href: "/admin/staff/leave", label: "Leave" },
          { label: "Balances" },
        ]}
        actions={<YearPicker year={year} basePath="/admin/staff/leave/balance" />}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={WalletIcon}
          title="No staff to show"
          description="Add staff and assign leave quotas to see balances."
        />
      ) : types.length === 0 ? (
        <EmptyState
          icon={WalletIcon}
          title="No leave types defined"
          description="Define leave types first."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="sticky left-0 bg-muted/40 min-w-[220px]">Staff</TableHead>
                {types.map((t) => (
                  <TableHead key={t.id} className="text-right min-w-[140px]">
                    <span className={cn("font-semibold", COLOR_TEXT[t.color] ?? "")}>
                      {t.code}
                    </span>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ staff, balances }) => {
                const name = `${staff.firstName} ${staff.lastName}`;
                return (
                  <TableRow key={staff.id}>
                    <TableCell className="sticky left-0 bg-card">
                      <div className="flex items-center gap-2">
                        <Avatar className="size-7">
                          {staff.photoUrl ? <AvatarImage src={staff.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{name}</p>
                          <p className="text-xs text-muted-foreground">{staff.employeeNo}</p>
                        </div>
                      </div>
                    </TableCell>
                    {types.map((t) => {
                      const b = balances.find((x) => x.leaveTypeId === t.id);
                      if (!b) return <TableCell key={t.id} className="text-right text-muted-foreground">—</TableCell>;
                      const isLow = b.available < 1;
                      const isNeg = b.available < 0;
                      return (
                        <TableCell key={t.id} className="text-right">
                          <div className="space-y-0.5">
                            <p className={cn(
                              "text-sm font-semibold tabular-nums",
                              isNeg ? "text-rose-600" : isLow ? "text-amber-600" : ""
                            )}>
                              {b.available}
                            </p>
                            <p className="text-[10px] text-muted-foreground tabular-nums">
                              alloc {b.allocated + b.carriedForward} · used {b.taken}
                              {b.pending > 0 ? ` · pend ${b.pending}` : ""}
                            </p>
                          </div>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        Legend:
        <Badge variant="default">≥ 1 day</Badge>
        <Badge variant="secondary" className="text-amber-700 dark:text-amber-400">Low</Badge>
        <Badge variant="destructive">Negative</Badge>
      </div>
    </>
  );
}
