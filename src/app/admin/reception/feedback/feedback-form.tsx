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
import { createFeedbackAction } from "./actions";

export function FeedbackForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [type, setType] = useState("COMPLIMENT");
  const [category, setCategory] = useState("OTHER");
  const [rating, setRating] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("type", type);
    fd.set("category", category);
    if (rating) fd.set("rating", rating);
    fd.set("isAnonymous", isAnonymous ? "true" : "false");

    startTransition(async () => {
      const r = await createFeedbackAction(fd);
      if (r.ok) {
        toast.success("Feedback logged");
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
        <Button><PlusIcon className="size-4" />Log feedback</Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Log feedback</SheetTitle>
          <SheetDescription>Capture what parents / visitors / staff say.</SheetDescription>
        </SheetHeader>
        <form onSubmit={submit} className="space-y-4 p-4">
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={isAnonymous} onCheckedChange={(v) => setIsAnonymous(v === true)} />
            Anonymous (hide name + contact)
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Name</Label>
              <Input name="name" defaultValue="" required={!isAnonymous} disabled={isAnonymous} placeholder={isAnonymous ? "Anonymous" : ""} />
            </div>
            <div className="space-y-1.5">
              <Label>Relation</Label>
              <Input name="relation" placeholder="Parent / Student / Visitor" disabled={isAnonymous} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input name="phone" type="tel" disabled={isAnonymous} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input name="email" type="email" disabled={isAnonymous} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v ?? "COMPLIMENT")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="COMPLIMENT">Compliment</SelectItem>
                  <SelectItem value="SUGGESTION">Suggestion</SelectItem>
                  <SelectItem value="COMPLAINT">Complaint</SelectItem>
                  <SelectItem value="QUERY">Query</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "OTHER")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACADEMIC">Academic</SelectItem>
                  <SelectItem value="STAFF">Staff</SelectItem>
                  <SelectItem value="TRANSPORT">Transport</SelectItem>
                  <SelectItem value="INFRASTRUCTURE">Infrastructure</SelectItem>
                  <SelectItem value="FEES">Fees</SelectItem>
                  <SelectItem value="SAFETY">Safety</SelectItem>
                  <SelectItem value="COMMUNICATION">Communication</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Rating (1-5)</Label>
              <Select value={rating} onValueChange={(v) => setRating(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No rating</SelectItem>
                  <SelectItem value="1">★ 1</SelectItem>
                  <SelectItem value="2">★★ 2</SelectItem>
                  <SelectItem value="3">★★★ 3</SelectItem>
                  <SelectItem value="4">★★★★ 4</SelectItem>
                  <SelectItem value="5">★★★★★ 5</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Subject</Label>
            <Input name="subject" required placeholder="e.g. Transport delay" />
          </div>

          <div className="space-y-1.5">
            <Label>Message</Label>
            <Textarea name="message" rows={5} required />
          </div>

          <SheetFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Submit"}</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
