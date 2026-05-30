"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { PhotoUpload } from "@/components/photo-upload";
import { createTestimonialAction, updateTestimonialAction } from "./actions";

export type TestimonialFormValues = {
  id?: string;
  name?: string;
  role?: string;
  designation?: string | null;
  photoUrl?: string | null;
  message?: string;
  rating?: number;
  featured?: boolean;
  published?: boolean;
  sortOrder?: number;
};

export function TestimonialForm({
  testimonial, trigger,
}: { testimonial?: TestimonialFormValues; trigger?: React.ReactNode } = {}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const mode = testimonial?.id ? "edit" : "create";

  const [role, setRole] = useState(testimonial?.role ?? "PARENT");
  const [rating, setRating] = useState(String(testimonial?.rating ?? 5));
  const [featured, setFeatured] = useState(testimonial?.featured ?? false);
  const [published, setPublished] = useState(testimonial?.published ?? true);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("role", role);
    fd.set("rating", rating);
    fd.set("featured", featured ? "true" : "false");
    fd.set("published", published ? "true" : "false");

    startTransition(async () => {
      const r =
        mode === "create"
          ? await createTestimonialAction(fd)
          : await updateTestimonialAction(testimonial!.id!, fd);
      if (r.ok) {
        toast.success(mode === "create" ? "Testimonial added" : "Updated");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(r.error);
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {trigger ?? <Button><PlusIcon className="size-4" />New testimonial</Button>}
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{mode === "create" ? "Add testimonial" : "Edit testimonial"}</SheetTitle>
          <SheetDescription>Published testimonials can be surfaced on the school website later.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <div className="flex items-start gap-4">
            <div>
              <PhotoUpload
                name="photoUrl"
                initialUrl={testimonial?.photoUrl ?? null}
                fallbackText={(testimonial?.name ?? "?").slice(0, 1).toUpperCase()}
                kind="photo"
                label="Photo"
              />
            </div>
            <div className="grid flex-1 grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input name="name" defaultValue={testimonial?.name ?? ""} required placeholder="Priya Sharma" />
              </div>
              <div className="space-y-1.5">
                <Label>Designation / context</Label>
                <Input
                  name="designation"
                  defaultValue={testimonial?.designation ?? ""}
                  placeholder="Mother of Aarav, Class 5"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v ?? "PARENT")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PARENT">Parent</SelectItem>
                  <SelectItem value="STUDENT">Student</SelectItem>
                  <SelectItem value="ALUMNI">Alumni</SelectItem>
                  <SelectItem value="STAFF">Staff</SelectItem>
                  <SelectItem value="GUEST">Guest</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Rating</Label>
              <Select value={rating} onValueChange={(v) => setRating(v ?? "5")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">★★★★★</SelectItem>
                  <SelectItem value="4">★★★★</SelectItem>
                  <SelectItem value="3">★★★</SelectItem>
                  <SelectItem value="2">★★</SelectItem>
                  <SelectItem value="1">★</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Sort order</Label>
              <Input name="sortOrder" type="number" min={0} defaultValue={testimonial?.sortOrder ?? 100} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea name="message" rows={6} defaultValue={testimonial?.message ?? ""} required placeholder="What did they say?" />
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={featured} onCheckedChange={(v) => setFeatured(v === true)} />
              Featured (pin to top)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={published} onCheckedChange={(v) => setPublished(v === true)} />
              Published
            </label>
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Add" : "Save"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
