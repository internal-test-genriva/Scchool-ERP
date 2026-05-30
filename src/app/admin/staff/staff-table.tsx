"use client";

import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/data-table";
import { initials } from "@/lib/format";
import { StaffRowActions } from "./row-actions";

export type StaffRow = {
  id: string;
  employeeNo: string;
  firstName: string;
  lastName: string;
  designation: string;
  email: string | null;
  phone: string | null;
  status: "ACTIVE" | "ON_LEAVE" | "INACTIVE";
  photoUrl: string | null;
  deletedAt: Date | string | null;
  subjects: string[];
  classTeacherOfCount: number;
  department: { id: string; name: string } | null;
  basicSalaryPaise: number;
  hraPaise: number;
  allowancesPaise: number;
};

const statusVariant: Record<StaffRow["status"], "default" | "secondary" | "outline"> = {
  ACTIVE: "default",
  ON_LEAVE: "secondary",
  INACTIVE: "outline",
};

const columns: ColumnDef<StaffRow>[] = [
  {
    id: "name",
    header: "Staff",
    cell: ({ row }) => {
      const s = row.original;
      const name = `${s.firstName} ${s.lastName}`;
      return (
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            {s.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
            <AvatarFallback className="text-[10px]">{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link href={`/admin/staff/${s.id}`} className="block truncate font-medium hover:underline">
              {name}
            </Link>
            <p className="truncate text-xs text-muted-foreground">{s.employeeNo}</p>
          </div>
        </div>
      );
    },
  },
  {
    id: "designation",
    header: "Designation",
    cell: ({ row }) => (
      <div className="space-y-0.5">
        <p className="text-sm">{row.original.designation}</p>
        {row.original.department ? (
          <p className="text-xs text-muted-foreground">{row.original.department.name}</p>
        ) : null}
      </div>
    ),
  },
  {
    id: "subjects",
    header: "Subjects",
    cell: ({ row }) => {
      const list = row.original.subjects;
      if (list.length === 0) return <span className="text-sm text-muted-foreground">—</span>;
      return (
        <div className="flex max-w-[260px] flex-wrap gap-1">
          {list.slice(0, 3).map((s) => (
            <Badge key={s} variant="secondary" className="text-[10px]">
              {s}
            </Badge>
          ))}
          {list.length > 3 ? (
            <Badge variant="outline" className="text-[10px]">
              +{list.length - 3}
            </Badge>
          ) : null}
        </div>
      );
    },
  },
  {
    id: "contact",
    header: "Contact",
    cell: ({ row }) => (
      <div className="space-y-0.5 text-sm">
        <p className="truncate">{row.original.email ?? "—"}</p>
        <p className="text-xs text-muted-foreground">{row.original.phone ?? "—"}</p>
      </div>
    ),
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => {
      const s = row.original;
      if (s.deletedAt) return <Badge variant="destructive">Deleted</Badge>;
      return <Badge variant={statusVariant[s.status]}>{s.status.replace("_", " ")}</Badge>;
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const s = row.original;
      return (
        <StaffRowActions
          id={s.id}
          isDeleted={Boolean(s.deletedAt)}
          name={`${s.firstName} ${s.lastName}`}
        />
      );
    },
  },
];

export function StaffTable({ rows }: { rows: StaffRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      rowKey={(r) => r.id}
      emptyTitle="No staff match your filters"
      emptyDescription="Try clearing filters or add a new staff member."
    />
  );
}
