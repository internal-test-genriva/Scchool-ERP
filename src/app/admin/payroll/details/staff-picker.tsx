"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

type StaffOpt = {
  id: string;
  firstName: string;
  lastName: string;
  employeeNo: string;
  designation: string | null;
};

export function StaffPicker({
  staffList, currentId,
}: { staffList: StaffOpt[]; currentId: string | null }) {
  const router = useRouter();
  const search = useSearchParams();
  const [, startTransition] = useTransition();

  function pick(id: string) {
    const params = new URLSearchParams(search.toString());
    params.set("staffId", id);
    startTransition(() => router.push(`/admin/payroll/details?${params.toString()}`));
  }

  return (
    <Select value={currentId ?? ""} onValueChange={(v) => pick(v ?? "")}>
      <SelectTrigger className="w-72">
        <SelectValue placeholder="Pick a staff member…" />
      </SelectTrigger>
      <SelectContent>
        {staffList.slice(0, 1500).map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.firstName} {s.lastName} · {s.employeeNo}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
