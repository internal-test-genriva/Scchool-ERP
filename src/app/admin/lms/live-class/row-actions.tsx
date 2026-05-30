"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  MoreVerticalIcon, PencilIcon, RadioIcon, CheckCircleIcon, XCircleIcon, Trash2Icon,
} from "lucide-react";
import type { LiveClassStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LiveClassForm, type LiveClassFormValues } from "./live-class-form";
import { deleteLiveClassAction, setLiveClassStatusAction } from "./actions";

type SectionOpt = { id: string; label: string };
type SubjectOpt = { id: string; name: string };
type StaffOpt = { id: string; firstName: string; lastName: string };

export function LiveClassRowActions({
  liveClass, sections, subjects, staff,
}: {
  liveClass: LiveClassFormValues;
  sections: SectionOpt[];
  subjects: SubjectOpt[];
  staff: StaffOpt[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) { toast.success(msg); router.refresh(); }
      else toast.error(r.error ?? "Failed");
    });
  }

  function setStatus(status: LiveClassStatus) {
    act(() => setLiveClassStatusAction(liveClass.id!, status), `Marked ${status}`);
  }

  function remove() {
    act(() => deleteLiveClassAction(liveClass.id!), "Deleted");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <LiveClassForm
          liveClass={liveClass}
          sections={sections}
          subjects={subjects}
          staff={staff}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" /> Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        {liveClass.status !== "LIVE" ? (
          <DropdownMenuItem onSelect={() => setStatus("LIVE")} disabled={pending}>
            <RadioIcon className="size-4" /> Start (mark LIVE)
          </DropdownMenuItem>
        ) : null}
        {liveClass.status !== "ENDED" ? (
          <DropdownMenuItem onSelect={() => setStatus("ENDED")} disabled={pending}>
            <CheckCircleIcon className="size-4" /> End
          </DropdownMenuItem>
        ) : null}
        {liveClass.status !== "CANCELLED" ? (
          <DropdownMenuItem onSelect={() => setStatus("CANCELLED")} disabled={pending} className="text-rose-600">
            <XCircleIcon className="size-4" /> Cancel
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <ConfirmDialog
          title="Delete live class?"
          description="The meeting record and attendance log will be removed."
          destructive
          confirmLabel="Delete"
          onConfirm={async () => { remove(); }}
          trigger={
            <DropdownMenuItem
              onSelect={(e) => e.preventDefault()}
              className="text-rose-600"
              disabled={pending}
            >
              <Trash2Icon className="size-4" /> Delete
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
