import { ShieldCheckIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listPermissionsWithGrants } from "@/server/permission/service";
import { GrantToggle } from "./grant-toggle";

export const dynamic = "force-dynamic";

const ROLES = ["ADMIN", "TEACHER", "STUDENT", "PARENT"] as const;

export default async function RolesPage() {
  const permissions = await listPermissionsWithGrants();

  return (
    <>
      <PageHeader
        title="Roles & permissions"
        description="Built-in role defaults (with subtle highlight) plus extra grants you toggle here."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Roles" },
        ]}
      />

      <Card>
        <CardContent className="p-5 text-sm">
          <div className="flex items-start gap-3 text-muted-foreground">
            <ShieldCheckIcon className="mt-0.5 size-4" />
            <p>
              Every role has a built-in set of permissions (filled-in cells you can't toggle).
              Use the toggles to grant extra permissions on top of the defaults.
              Admin always has everything.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="min-w-[260px]">Permission</TableHead>
              {ROLES.map((r) => (
                <TableHead key={r} className="text-center">
                  {r.charAt(0) + r.slice(1).toLowerCase()}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {permissions.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">{p.key}</p>
                    <p className="text-sm">{p.description}</p>
                  </div>
                </TableCell>
                {ROLES.map((role) => {
                  const isDefault = p.defaultRoles.includes(role);
                  const isExtra = p.extraRoles.includes(role);
                  return (
                    <TableCell key={role} className="text-center">
                      <div className="flex justify-center">
                        <GrantToggle
                          permissionId={p.id}
                          role={role}
                          isDefault={isDefault}
                          isExtra={isExtra}
                        />
                      </div>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
