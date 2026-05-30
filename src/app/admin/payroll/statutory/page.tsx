import { ScaleIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listStatutory } from "@/server/statutory-deduction/service";
import { formatINR } from "@/lib/format";
import { StatutoryForm } from "./statutory-form";
import { StatutoryRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function StatutoryPage() {
  const rows = await listStatutory();

  return (
    <>
      <PageHeader
        title="Statutory deductions"
        description="PF · ESI · Professional Tax · TDS. Employee + employer rates, ceiling and threshold."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Statutory" },
        ]}
        actions={<StatutoryForm trigger={<Button><PlusIcon className="size-4" />New deduction</Button>} />}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={ScaleIcon}
          title="No statutory rules defined"
          description="Set up PF (12% of basic, cap ₹15,000), ESI (0.75% gross), Professional Tax, TDS as applicable."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Rule</TableHead>
                <TableHead>Kind</TableHead>
                <TableHead>Applies to</TableHead>
                <TableHead className="text-right">Employee %</TableHead>
                <TableHead className="text-right">Employer %</TableHead>
                <TableHead className="text-right">Ceiling</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <p className="font-medium">{s.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{s.code}</p>
                  </TableCell>
                  <TableCell><Badge variant="secondary">{s.kind}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{s.appliesTo}</TableCell>
                  <TableCell className="text-right tabular-nums">{(s.employeeRate / 100).toFixed(2)}%</TableCell>
                  <TableCell className="text-right tabular-nums">{(s.employerRate / 100).toFixed(2)}%</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground tabular-nums">
                    {s.ceilingPaise ? formatINR(s.ceilingPaise) : "—"}
                  </TableCell>
                  <TableCell>
                    {s.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                  </TableCell>
                  <TableCell>
                    <StatutoryRowActions
                      statutory={{
                        id: s.id,
                        name: s.name,
                        code: s.code,
                        kind: s.kind,
                        employeeRatePercent: s.employeeRate / 100,
                        employerRatePercent: s.employerRate / 100,
                        ceilingRupees: s.ceilingPaise != null ? s.ceilingPaise / 100 : null,
                        thresholdRupees: s.thresholdPaise != null ? s.thresholdPaise / 100 : null,
                        appliesTo: s.appliesTo,
                        description: s.description,
                        active: s.active,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
