import { PencilLineIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Marks entry"
      description="Enter and submit marks for your subject."
      crumbs={[{ href: "/teacher", label: "Teacher" }, { label: "Marks entry" }]}
      icon={PencilLineIcon}
      phase="Phase 4"
    />
  );
}
