import Link from "next/link";
import { ImageIcon, ExternalLinkIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { FilterSelect } from "@/components/filter-select";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { db } from "@/lib/db";
import { initials } from "@/lib/format";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string };

export default async function PhotosPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const activeYear = await getActiveAcademicYear();
  const sections = activeYear ? await listSectionsBriefForYear(activeYear.id) : [];
  const sectionId = sp.sectionId ?? "";

  let rows: Array<{ id: string; name: string; admissionNo: string; photoUrl: string | null }> = [];
  if (sectionId && activeYear) {
    const enrollments = await db.studentEnrollment.findMany({
      where: { sectionId, academicYearId: activeYear.id },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, admissionNo: true, photoUrl: true } },
      },
      orderBy: { student: { firstName: "asc" } },
    });
    rows = enrollments.map((e) => ({
      id: e.student.id,
      name: `${e.student.firstName} ${e.student.lastName}`,
      admissionNo: e.student.admissionNo,
      photoUrl: e.student.photoUrl,
    }));
  }

  const withPhoto = rows.filter((r) => r.photoUrl);
  const withoutPhoto = rows.length - withPhoto.length;

  return (
    <>
      <PageHeader
        title="Profile photos"
        description="Bulk preview and download student profile photos by section."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Photos" },
        ]}
      />

      <FilterSelect
        param="sectionId"
        placeholder="Select section"
        options={sections.map((s) => ({ value: s.id, label: s.label }))}
      />

      {!sectionId ? (
        <EmptyState icon={ImageIcon} title="Pick a section" description="Choose a section to load student photos." />
      ) : rows.length === 0 ? (
        <EmptyState icon={ImageIcon} title="No students in this section" />
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            {withPhoto.length} with photo · {withoutPhoto} missing photo
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {rows.map((r) => (
              <Card key={r.id}>
                <CardContent className="flex flex-col items-center gap-2 p-3 text-center">
                  <Avatar className="size-20">
                    {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={r.name} /> : null}
                    <AvatarFallback>{initials(r.name)}</AvatarFallback>
                  </Avatar>
                  <p className="line-clamp-1 text-xs font-medium">{r.name}</p>
                  <p className="text-[10px] text-muted-foreground">{r.admissionNo}</p>
                  {r.photoUrl ? (
                    <Button asChild size="sm" variant="outline" className="h-7 w-full text-[10px]">
                      <Link href={r.photoUrl} target="_blank" rel="noreferrer">
                        <ExternalLinkIcon className="size-3" /> Open
                      </Link>
                    </Button>
                  ) : (
                    <p className="text-[10px] text-rose-600">No photo</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </>
  );
}
