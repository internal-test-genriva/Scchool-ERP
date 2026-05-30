import { redirect } from "next/navigation";

export default function ReceptionRedirect() {
  redirect("/admin/reception/inquiry");
}
