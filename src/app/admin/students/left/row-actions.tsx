"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreVerticalIcon, RotateCcwIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { reinstateStudentAction } from "./actions";

export function LeftRowActions({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function reinstate() {
    startTransition(async () => {
      const r = await reinstateStudentAction(id);
      if (r.ok) {
        toast.success(`${name} reinstated`);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`/admin/students/${id}`}>
            <UserIcon className="size-4" />
            View profile
          </Link>
        </DropdownMenuItem>
        <ConfirmDialog
          title="Reinstate student?"
          description={`This will mark ${name} as ACTIVE again and clear separation flags.`}
          confirmLabel="Reinstate"
          onConfirm={async () => { reinstate(); }}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={pending}>
              <RotateCcwIcon className="size-4" />
              Reinstate
            </DropdownMenuItem>
          }
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
