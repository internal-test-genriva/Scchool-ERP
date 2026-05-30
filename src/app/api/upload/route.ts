import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { uploadDocument, uploadPhoto } from "@/server/upload/service";

export const runtime = "nodejs";

const PHOTO_ROLES = ["ADMIN", "TEACHER", "STUDENT", "PARENT"];
const DOC_ROLES = ["ADMIN", "TEACHER"];

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "photo");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing file" }, { status: 400 });
  }

  try {
    if (kind === "photo" || kind === "logo") {
      if (!PHOTO_ROLES.includes(session.user.role)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const result = await uploadPhoto(file, kind);
      return NextResponse.json(result);
    }
    if (kind === "document") {
      if (!DOC_ROLES.includes(session.user.role)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const result = await uploadDocument(file);
      return NextResponse.json(result);
    }
    return NextResponse.json({ error: "Unknown kind" }, { status: 400 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
