"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MoreVerticalIcon, PencilIcon, StarIcon, EyeIcon, EyeOffIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TestimonialForm, type TestimonialFormValues } from "./testimonial-form";
import {
  deleteTestimonialAction, toggleFeaturedAction, togglePublishedAction,
} from "./actions";

export function TestimonialActions({ testimonial }: { testimonial: TestimonialFormValues }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function act(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    startTransition(async () => {
      const r = await fn();
      if (r.ok) { toast.success(msg); router.refresh(); }
      else toast.error(r.error ?? "Failed");
    });
  }

  function remove() {
    act(() => deleteTestimonialAction(testimonial.id!), "Deleted");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-7">
          <MoreVerticalIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <TestimonialForm
          testimonial={testimonial}
          trigger={
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
              <PencilIcon className="size-4" /> Edit
            </DropdownMenuItem>
          }
        />
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => act(() => toggleFeaturedAction(testimonial.id!), testimonial.featured ? "Unfeatured" : "Featured")}
          disabled={pending}
        >
          <StarIcon className="size-4" /> {testimonial.featured ? "Unfeature" : "Feature"}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => act(() => togglePublishedAction(testimonial.id!), testimonial.published ? "Unpublished" : "Published")}
          disabled={pending}
        >
          {testimonial.published ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          {testimonial.published ? "Unpublish" : "Publish"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <ConfirmDialog
          title="Delete testimonial?"
          description="This cannot be undone."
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
