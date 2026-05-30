import { notFound } from "next/navigation";
import { FileStackIcon, PlusIcon, UsersIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getTemplate } from "@/server/salary-template/service";
import { listComponents, formatComponentValue } from "@/server/salary-component/service";
import { db } from "@/lib/db";
import { TemplateForm } from "../template-form";
import { AddComponentForm } from "./add-component-form";
import { RemoveComponentButton } from "./remove-component-button";
import { ApplyToStaffForm } from "./apply-to-staff-form";

export const dynamic = "force-dynamic";

export default async function TemplateDetailPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [template, components, allStaff] = await Promise.all([
    getTemplate(id),
    listComponents(),
    db.staff.findMany({
      where: { deletedAt: null, status: { not: "INACTIVE" } },
      select: { id: true, firstName: true, lastName: true, employeeNo: true, designation: true },
      orderBy: { firstName: "asc" },
    }),
  ]);
  if (!template) notFound();

  const usedComponentIds = new Set(template.components.map((c) => c.componentId));
  const availableComponents = components.filter((c) => !usedComponentIds.has(c.id));

  return (
    <>
      <PageHeader
        title={template.name}
        description={`${template.components.length} component${template.components.length === 1 ? "" : "s"} · ${template.staff.length} staff`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { href: "/admin/payroll/templates", label: "Templates" },
          { label: template.name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <ApplyToStaffForm
              templateId={template.id}
              templateName={template.name}
              allStaff={allStaff}
              alreadyApplied={new Set(template.staff.map((s) => s.id))}
              trigger={<Button variant="outline"><UsersIcon className="size-4" />Apply to staff</Button>}
            />
            <AddComponentForm
              templateId={template.id}
              availableComponents={availableComponents}
              trigger={<Button><PlusIcon className="size-4" />Add component</Button>}
            />
            <TemplateForm template={template} trigger={<Button variant="outline">Edit</Button>} />
          </div>
        }
      />

      {template.description ? (
        <p className="text-sm text-muted-foreground">{template.description}</p>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Components in this template</h2>
        {template.components.length === 0 ? (
          <EmptyState
            icon={FileStackIcon}
            title="No components bound"
            description="Use Add component to bind salary components and (optionally) override the value."
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Component</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Calculation</TableHead>
                  <TableHead className="text-right">Default value</TableHead>
                  <TableHead className="text-right">Template override</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {template.components.map((tc) => (
                  <TableRow key={tc.id}>
                    <TableCell>
                      <p className="font-medium">{tc.component.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{tc.component.code}</p>
                    </TableCell>
                    <TableCell>
                      {tc.component.type === "EARNING" ? (
                        <Badge>Earning</Badge>
                      ) : (
                        <Badge variant="destructive">Deduction</Badge>
                      )}
                    </TableCell>
                    <TableCell><Badge variant="secondary" className="text-[10px]">{tc.component.calculation}</Badge></TableCell>
                    <TableCell className="text-right tabular-nums">{formatComponentValue(tc.component)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {tc.valueOverride != null
                        ? formatComponentValue({ calculation: tc.component.calculation, value: tc.valueOverride })
                        : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      <RemoveComponentButton templateId={template.id} componentId={tc.componentId} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Staff using this template ({template.staff.length})</h2>
        {template.staff.length === 0 ? (
          <p className="text-sm text-muted-foreground">No staff are assigned this template yet.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Employee</TableHead>
                  <TableHead>Designation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {template.staff.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <p className="font-medium">{s.firstName} {s.lastName}</p>
                      <p className="text-xs text-muted-foreground">{s.employeeNo}</p>
                    </TableCell>
                    <TableCell className="text-sm">{s.designation}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}
