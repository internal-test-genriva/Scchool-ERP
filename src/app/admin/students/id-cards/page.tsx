import Link from "next/link";
import { IdCardIcon, UserIcon, UsersIcon, BusIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { FilterSelect } from "@/components/filter-select";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initials } from "@/lib/format";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string; kind?: string };

export default async function IdCardsPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const kind = sp.kind === "PARENT" || sp.kind === "TRANSPORT" ? sp.kind : "STUDENT";
  const activeYear = await getActiveAcademicYear();
  const sections = activeYear ? await listSectionsBriefForYear(activeYear.id) : [];

  const sectionId = sp.sectionId ?? "";
  let rows: Array<{
    studentId: string; firstName: string; lastName: string; admissionNo: string;
    photoUrl: string | null; class: string;
  }> = [];

  if (sectionId && activeYear) {
    const enrollments = await db.studentEnrollment.findMany({
      where: { sectionId, academicYearId: activeYear.id },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, admissionNo: true, photoUrl: true } },
        section: { include: { class: true } },
      },
      orderBy: { student: { firstName: "asc" } },
    });
    rows = enrollments.map((e) => ({
      studentId: e.student.id,
      firstName: e.student.firstName,
      lastName: e.student.lastName,
      admissionNo: e.student.admissionNo,
      photoUrl: e.student.photoUrl,
      class: `${e.section.class.name} · ${e.section.name}`,
    }));
  }

  return (
    <>
      <PageHeader
        title="ID cards"
        description="Generate printable ID cards for students, parents and transport users."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "ID cards" },
        ]}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <KindCard kind="STUDENT" active={kind === "STUDENT"} icon={UserIcon} label="Student ID" />
        <KindCard kind="PARENT" active={kind === "PARENT"} icon={UsersIcon} label="Parent ID" />
        <KindCard kind="TRANSPORT" active={kind === "TRANSPORT"} icon={BusIcon} label="Transport ID" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterSelect
          param="sectionId"
          placeholder="Select section"
          options={sections.map((s) => ({ value: s.id, label: s.label }))}
        />
        {sectionId ? (
          <Button asChild>
            <Link href={`/admin/students/id-cards/print?sectionId=${sectionId}&kind=${kind}`} target="_blank">
              Print ID cards →
            </Link>
          </Button>
        ) : null}
      </div>

      {!sectionId ? (
        <EmptyState icon={IdCardIcon} title="Pick a section to preview" description="Choose a section above to load students." />
      ) : rows.length === 0 ? (
        <EmptyState icon={IdCardIcon} title="No students in this section" description="Try another section." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {rows.slice(0, 24).map((r) => {
            const name = `${r.firstName} ${r.lastName}`;
            return (
              <Card key={r.studentId}>
                <CardContent className="flex flex-col items-center gap-2 p-3 text-center">
                  <Avatar className="size-14">
                    {r.photoUrl ? <AvatarImage src={r.photoUrl} alt={name} /> : null}
                    <AvatarFallback>{initials(name)}</AvatarFallback>
                  </Avatar>
                  <p className="text-xs font-medium leading-tight">{name}</p>
                  <p className="text-[10px] text-muted-foreground">{r.admissionNo}</p>
                  <p className="text-[10px] text-muted-foreground">{r.class}</p>
                </CardContent>
              </Card>
            );
          })}
          {rows.length > 24 ? (
            <Card>
              <CardContent className="flex h-full items-center justify-center p-3 text-center text-xs text-muted-foreground">
                +{rows.length - 24} more in print
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </>
  );
}

function KindCard({
  kind, active, icon: Icon, label,
}: { kind: string; active: boolean; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link href={`/admin/students/id-cards?kind=${kind}`}>
      <Card className={active ? "ring-2 ring-primary" : ""}>
        <CardContent className="flex items-center gap-3 p-4">
          <div className="flex size-10 items-center justify-center rounded-lg bg-muted">
            <Icon className="size-5" />
          </div>
          <p className="text-sm font-semibold">{label}</p>
        </CardContent>
      </Card>
    </Link>
  );
}
