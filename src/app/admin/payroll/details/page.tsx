import { UserCogIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { listAllStaffWithSalary, getStaffSalaryDetail } from "@/server/salary-detail/service";
import { listTemplates } from "@/server/salary-template/service";
import { listComponents } from "@/server/salary-component/service";
import { initials, formatINR } from "@/lib/format";
import { StaffPicker } from "./staff-picker";
import { TemplateBinder } from "./template-binder";
import { OverrideForm } from "./override-form";
import { RemoveOverrideButton } from "./remove-override-button";

export const dynamic = "force-dynamic";

type Search = { staffId?: string };

export default async function SalaryDetailsPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const [staffList, templates, components] = await Promise.all([
    listAllStaffWithSalary(),
    listTemplates(),
    listComponents(),
  ]);

  const staffId = sp.staffId;
  const detail = staffId ? await getStaffSalaryDetail(staffId) : null;

  return (
    <>
      <PageHeader
        title="Salary details"
        description="Per-staff salary breakdown. Bind a template and override individual components."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Details" },
        ]}
        actions={<StaffPicker staffList={staffList} currentId={staffId ?? null} />}
      />

      {!staffId || !detail ? (
        <EmptyState
          icon={UserCogIcon}
          title="Pick a staff member"
          description="Choose a staff from the picker to view and edit their salary structure."
        />
      ) : (
        <>
          {/* Header card */}
          <Card>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <Avatar className="size-14">
                {detail.staff.photoUrl ? <AvatarImage src={detail.staff.photoUrl} alt={detail.staff.firstName} /> : null}
                <AvatarFallback>{initials(`${detail.staff.firstName} ${detail.staff.lastName}`)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold">
                  {detail.staff.firstName} {detail.staff.lastName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {detail.staff.employeeNo} · {detail.staff.designation}
                  {detail.staff.department ? ` · ${detail.staff.department.name}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <TemplateBinder
                  staffId={detail.staff.id}
                  currentTemplateId={detail.staff.salaryTemplate?.id ?? null}
                  templates={templates.map((t) => ({ id: t.id, name: t.name, code: t.code }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Card>
              <CardContent className="space-y-1 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Basic (legacy)</p>
                <p className="text-xl font-semibold tabular-nums">{formatINR(detail.basicPaise)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Earnings</p>
                <p className="text-xl font-semibold tabular-nums">{formatINR(detail.earningsTotalPaise)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">Deductions</p>
                <p className="text-xl font-semibold tabular-nums">{formatINR(detail.deductionsTotalPaise)}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="space-y-1 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">Net pay</p>
                <p className="text-xl font-semibold tabular-nums">{formatINR(detail.netPayPaise)}</p>
              </CardContent>
            </Card>
          </div>

          {/* Lines (template + overrides) */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Components ({detail.lines.length})</h2>
              <OverrideForm
                staffId={detail.staff.id}
                allComponents={components.map((c) => ({
                  id: c.id, name: c.name, code: c.code, calculation: c.calculation, value: c.value,
                }))}
              />
            </div>
            {detail.lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">No components bound. Apply a template or add an override.</p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>Component</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Calculation</TableHead>
                      <TableHead className="text-right">Computed</TableHead>
                      <TableHead className="w-12" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.lines.map((l) => (
                      <TableRow key={l.code}>
                        <TableCell>
                          <p className="font-medium">{l.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{l.code}</p>
                        </TableCell>
                        <TableCell>
                          {l.type === "EARNING" ? <Badge>Earning</Badge> : <Badge variant="destructive">Deduction</Badge>}
                        </TableCell>
                        <TableCell><Badge variant="secondary" className="text-[10px]">{l.calculation}</Badge></TableCell>
                        <TableCell className="text-right tabular-nums">{formatINR(l.computedPaise)}</TableCell>
                        <TableCell>
                          {components.find((c) => c.code === l.code) ? (
                            <RemoveOverrideButton
                              staffId={detail.staff.id}
                              componentId={components.find((c) => c.code === l.code)!.id}
                            />
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>

          {/* Statutory */}
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">Statutory deductions</h2>
            {detail.statutoryLines.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No statutory rules apply (no active rules, or salary below threshold).
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border bg-card">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableHead>Deduction</TableHead>
                      <TableHead>Kind</TableHead>
                      <TableHead className="text-right">Employee</TableHead>
                      <TableHead className="text-right">Employer</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {detail.statutoryLines.map((s) => (
                      <TableRow key={s.code}>
                        <TableCell>
                          <p className="font-medium">{s.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{s.code}</p>
                        </TableCell>
                        <TableCell><Badge variant="secondary">{s.kind}</Badge></TableCell>
                        <TableCell className="text-right tabular-nums">{formatINR(s.employeePaise)}</TableCell>
                        <TableCell className="text-right tabular-nums text-muted-foreground">{formatINR(s.employerPaise)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
