import Link from "next/link";
import { FileStackIcon, PlusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { listTemplates } from "@/server/salary-template/service";
import { TemplateForm } from "./template-form";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const rows = await listTemplates();

  return (
    <>
      <PageHeader
        title="Salary templates"
        description="Reusable bundles of salary components. Apply a template to staff to share a common structure."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/payroll", label: "Payroll" },
          { label: "Templates" },
        ]}
        actions={<TemplateForm trigger={<Button><PlusIcon className="size-4" />New template</Button>} />}
      />

      {rows.length === 0 ? (
        <EmptyState
          icon={FileStackIcon}
          title="No templates yet"
          description="Create templates like Teacher Grade A, Admin Staff, Driver — each bundles its own components."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((t) => (
            <Link key={t.id} href={`/admin/payroll/templates/${t.id}`}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold">{t.name}</p>
                      <p className="font-mono text-[11px] text-muted-foreground">{t.code}</p>
                    </div>
                    {t.active ? <Badge>Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t.components.length} component{t.components.length === 1 ? "" : "s"}
                    {" · "}
                    {t._count.staff} staff
                  </p>
                  {t.description ? (
                    <p className="line-clamp-2 text-xs text-muted-foreground">{t.description}</p>
                  ) : null}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
