"use client";

import { useMemo, useState } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/data-table";
import { initials } from "@/lib/format";
import { StudentRowActions } from "./row-actions";
import { MultiEditForm } from "./multi-edit-form";
import type { SectionBrief } from "@/server/class-section/service";

export type StudentRow = {
  id: string;
  admissionNo: string;
  rollNo: string | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: "ACTIVE" | "INACTIVE" | "ALUMNI";
  photoUrl: string | null;
  deletedAt: Date | string | null;
  currentClass: string | null;
};

const statusVariant: Record<StudentRow["status"], "default" | "secondary" | "outline"> = {
  ACTIVE: "default",
  INACTIVE: "secondary",
  ALUMNI: "outline",
};

export function StudentsTable({
  rows,
  sections,
}: {
  rows: StudentRow[];
  sections: SectionBrief[];
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }
  function toggleAll() {
    setSelected((prev) => {
      if (prev.size === rows.length) return new Set();
      return new Set(rows.map((r) => r.id));
    });
  }
  function clear() {
    setSelected(new Set());
  }

  const allChecked = rows.length > 0 && selected.size === rows.length;
  const someChecked = selected.size > 0 && !allChecked;

  const columns = useMemo<ColumnDef<StudentRow>[]>(
    () => [
      {
        id: "select",
        header: () => (
          <input
            type="checkbox"
            checked={allChecked}
            ref={(el) => {
              if (el) el.indeterminate = someChecked;
            }}
            onChange={toggleAll}
            className="size-4 rounded border-border"
            aria-label="Select all rows"
          />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            checked={selected.has(row.original.id)}
            onChange={() => toggle(row.original.id)}
            className="size-4 rounded border-border"
            aria-label={`Select ${row.original.firstName}`}
          />
        ),
      },
      {
        id: "name",
        header: "Student",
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
                <Link href={`/admin/students/${s.id}`} className="block truncate font-medium hover:underline">
                  {name}
                </Link>
                <p className="truncate text-xs text-muted-foreground">{s.admissionNo}</p>
              </div>
            </div>
          );
        },
      },
      {
        id: "class",
        header: "Class",
        cell: ({ row }) => (
          <span className="text-sm">{row.original.currentClass ?? "—"}</span>
        ),
      },
      {
        id: "roll",
        header: "Roll",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.rollNo ?? "—"}</span>
        ),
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
          return <Badge variant={statusVariant[s.status]}>{s.status}</Badge>;
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const s = row.original;
          return (
            <StudentRowActions
              id={s.id}
              isDeleted={Boolean(s.deletedAt)}
              name={`${s.firstName} ${s.lastName}`}
            />
          );
        },
      },
    ],
    [allChecked, someChecked, selected],
  );

  return (
    <div className="space-y-3">
      {selected.size > 0 ? (
        <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm">
          <span className="font-medium">
            {selected.size} student{selected.size === 1 ? "" : "s"} selected
          </span>
          <div className="flex items-center gap-2">
            <MultiEditForm
              studentIds={[...selected]}
              sections={sections}
              onDone={clear}
              trigger={<Button size="sm">Multi-edit</Button>}
            />
            <Button size="sm" variant="ghost" onClick={clear}>
              Clear
            </Button>
          </div>
        </div>
      ) : null}

      <DataTable
        columns={columns}
        data={rows}
        rowKey={(r) => r.id}
        emptyTitle="No students match your filters"
        emptyDescription="Try clearing search or filters, or add a new student."
      />
    </div>
  );
}
