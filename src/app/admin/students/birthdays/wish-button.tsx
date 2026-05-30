"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { GiftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { wishBirthdayAction } from "./actions";

export function WishButton({ studentId, name }: { studentId: string; name: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const r = await wishBirthdayAction(studentId);
          if (r.ok) { toast.success(`Wished ${name} 🎉`); router.refresh(); }
          else toast.error(r.error);
        });
      }}
    >
      <GiftIcon className="size-4" /> Wish
    </Button>
  );
}
