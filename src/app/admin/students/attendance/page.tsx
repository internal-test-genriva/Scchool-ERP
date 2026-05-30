import { redirect } from "next/navigation";

export default function StudentsAttendanceRedirect() {
  redirect("/admin/attendance");
}
