"use client";

import { Trash2Icon } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  deleteBankAccountAction,
  deleteFamilyMemberAction,
  deleteQualificationAction,
  deleteExperienceAction,
  deleteStaffDocumentAction,
} from "./actions";

type Kind = "bank" | "family" | "qual" | "exp" | "doc";

const META: Record<Kind, { title: (label: string) => string; success: string; fn: (id: string, staffId: string) => Promise<{ ok: true } | { ok: false; error: string }> }> = {
  bank:   { title: (l) => `Delete bank account "${l}"?`, success: "Bank account deleted", fn: deleteBankAccountAction },
  family: { title: (l) => `Remove ${l}?`, success: "Family member removed", fn: deleteFamilyMemberAction },
  qual:   { title: (l) => `Delete qualification "${l}"?`, success: "Qualification deleted", fn: deleteQualificationAction },
  exp:    { title: (l) => `Delete experience at ${l}?`, success: "Experience deleted", fn: deleteExperienceAction },
  doc:    { title: (l) => `Delete document "${l}"?`, success: "Document deleted", fn: deleteStaffDocumentAction },
};

export function DeleteRowButton({
  kind,
  id,
  staffId,
  label,
}: {
  kind: Kind;
  id: string;
  staffId: string;
  label: string;
}) {
  const m = META[kind];
  return (
    <ConfirmDialog
      title={m.title(label)}
      destructive
      confirmLabel="Delete"
      successMessage={m.success}
      onConfirm={async () => {
        const r = await m.fn(id, staffId);
        return r.ok ? undefined : { error: r.error };
      }}
      trigger={
        <Button variant="ghost" size="icon" aria-label="Delete">
          <Trash2Icon className="size-4 text-rose-600" />
        </Button>
      }
    />
  );
}
