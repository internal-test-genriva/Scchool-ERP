import { redirect } from "next/navigation";

export default function LmsIndex() {
  redirect("/admin/lms/study-material");
}
