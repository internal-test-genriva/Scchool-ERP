"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function StudentPicker({ students, value }: {
  students: { id: string; label: string }[];
  value?: string;
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const current = value ? students.find((s) => s.id === value) : null;

  const filtered = useMemo(() => {
    if (!q.trim()) return students.slice(0, 12);
    const lc = q.toLowerCase();
    return students.filter((s) => s.label.toLowerCase().includes(lc)).slice(0, 30);
  }, [q, students]);

  function pick(id: string) {
    const params = new URLSearchParams(sp);
    params.set("studentId", id);
    router.push(`/admin/result/student-result?${params.toString()}`);
  }

  return (
    <div className="space-y-2 rounded-2xl border border-black/5 bg-white p-3">
      <Label className="text-xs uppercase tracking-wide text-[#6e655c]">
        Student {current ? `· ${current.label}` : ""}
      </Label>
      <div className="relative">
        <SearchIcon className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#6e655c]" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder="Search by name or admission number" />
      </div>
      {q.trim() ? (
        <div className="max-h-56 overflow-y-auto rounded-lg border border-black/5">
          {filtered.length === 0 ? (
            <p className="p-3 text-xs text-[#6e655c]">No matches</p>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                onClick={() => pick(s.id)}
                className="block w-full px-3 py-1.5 text-left text-sm hover:bg-[var(--brand-3,#fff1e6)]"
              >
                {s.label}
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
