import { BookMarkedIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Homework"
      description="What your child is working on."
      crumbs={[{ href: "/parent", label: "Parent" }, { label: "Homework" }]}
      icon={BookMarkedIcon}
      phase="Phase 2"
    />
  );
}
