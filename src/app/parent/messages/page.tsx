import { MessageSquareIcon } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function Page() {
  return (
    <ComingSoon
      title="Messages"
      description="Threaded conversations with the class teacher."
      crumbs={[{ href: "/parent", label: "Parent" }, { label: "Messages" }]}
      icon={MessageSquareIcon}
      phase="Phase 5"
    />
  );
}
