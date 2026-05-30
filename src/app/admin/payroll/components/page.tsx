import { ListIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listComponents, formatComponentValue } from "@/server/salary-component/service";
import { ComponentForm } from "./component-form";
import { ComponentRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function ComponentsPage() {
  const rows = await listComponents();

  return (
    <>
      <PageHeader
        title="Salary components"
        description="Earnings and deductions building blocks. Used in salary templates and per-staff overrides."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Components" },
        ]}
        actions={<ComponentForm trigger={<Button><PlusIcon className="size-4" />New component</Button>} />}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={ListIcon}
          title="No components yet"
          description="Start with the basics — Basic, HRA, Conveyance, Special Allowance, then bind them in a Salary Template."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Component</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Calculation</TableHead>
                <TableHead className="text-right">Value</TableHead>
                <TableHead>Taxable</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <p className="font-medium">{c.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{c.code}</p>
                  </TableCell>
                  <TableCell>
                    {c.type === "EARNING" ? (
                      <Badge>Earning</Badge>
                    ) : (
                      <Badge variant="destructive">Deduction</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[10px]">{c.calculation}</Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatComponentValue(c)}
                  </TableCell>
                  <TableCell className="text-xs">{c.taxable ? "Yes" : "No"}</TableCell>
                  <TableCell>
                    {c.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                  </TableCell>
                  <TableCell>
                    <ComponentRowActions
                      component={{
                        id: c.id,
                        name: c.name,
                        code: c.code,
                        type: c.type,
                        calculation: c.calculation,
                        valueRupeesOrPercent:
                          c.calculation === "FIXED" ? c.value / 100 : c.value / 100,
                        taxable: c.taxable,
                        description: c.description,
                        sortOrder: c.sortOrder,
                        active: c.active,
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
