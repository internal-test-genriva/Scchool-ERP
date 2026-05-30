import { notFound } from "next/navigation";
import Link from "next/link";
import { PencilIcon, RotateCcwIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { getStudent, getStudentActivity } from "@/server/student/service";
import { listSectionsBriefForYear } from "@/server/class-section/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { formatDate, formatDateTime, initials } from "@/lib/format";
import { StudentForm } from "../student-form";
import { RestoreStudentButton } from "./restore-button";

export const dynamic = "force-dynamic";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm">{value ?? "—"}</p>
    </div>
  );
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [student, activeYear, activity] = await Promise.all([
    getStudent(id),
    getActiveAcademicYear(),
    getStudentActivity(id),
  ]);
  if (!student) notFound();

  const sections = activeYear
    ? await listSectionsBriefForYear(activeYear.id)
    : [];

  const currentEnrollment = activeYear
    ? student.enrollments.find((e) => e.academicYearId === activeYear.id)
    : undefined;

  const name = `${student.firstName} ${student.lastName}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title={name}
        description={`${student.admissionNo}${
          currentEnrollment
            ? ` · ${currentEnrollment.section.class.name} ${currentEnrollment.section.name}`
            : ""
        }`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {student.deletedAt ? (
              <RestoreStudentButton id={student.id} name={name} />
            ) : null}
            <StudentForm
              mode="edit"
              sections={sections}
              student={{
                id: student.id,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.user.email,
                gender: student.gender,
                dob: student.dob,
                bloodGroup: student.bloodGroup,
                phone: student.phone,
                address: student.address,
                photoUrl: student.photoUrl,
                rollNo: student.rollNo,
                status: student.status,
                currentSectionId: currentEnrollment?.sectionId ?? null,
              }}
              trigger={
                <Button variant="outline">
                  <PencilIcon className="size-4" />
                  Edit
                </Button>
              }
            />
          </div>
        }
      />

      <div className="flex flex-col gap-6 lg:flex-row">
        <Card className="lg:w-80">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <Avatar className="size-24">
              {student.photoUrl ? <AvatarImage src={student.photoUrl} alt={name} /> : null}
              <AvatarFallback className="text-xl">{initials(name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-base font-semibold">{name}</p>
              <p className="text-xs text-muted-foreground">{student.admissionNo}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={student.status === "ACTIVE" ? "default" : "secondary"}>
                {student.status}
              </Badge>
              {student.deletedAt ? <Badge variant="destructive">Deleted</Badge> : null}
            </div>
            {currentEnrollment ? (
              <p className="text-xs text-muted-foreground">
                Enrolled in{" "}
                <span className="font-medium text-foreground">
                  {currentEnrollment.section.class.name} {currentEnrollment.section.name}
                </span>
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Not enrolled this year</p>
            )}
          </CardContent>
        </Card>

        <div className="min-w-0 flex-1">
          <Tabs defaultValue="overview">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="attendance">Attendance</TabsTrigger>
              <TabsTrigger value="fees">Fees</TabsTrigger>
              <TabsTrigger value="exams">Exams</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4">
              <Card>
                <CardContent className="grid grid-cols-2 gap-x-4 gap-y-5 p-6 sm:grid-cols-3">
                  <Field label="Roll number" value={student.rollNo} />
                  <Field label="Gender" value={student.gender} />
                  <Field label="Date of birth" value={formatDate(student.dob)} />
                  <Field label="Blood group" value={student.bloodGroup} />
                  <Field label="Email" value={student.user.email} />
                  <Field label="Phone" value={student.phone} />
                  <Field
                    label="Address"
                    value={
                      student.address ? (
                        <span className="whitespace-pre-wrap">{student.address}</span>
                      ) : null
                    }
                  />
                  <Field
                    label="Guardians"
                    value={
                      student.guardians.length === 0
                        ? null
                        : student.guardians
                            .map((g) => `${g.parent.firstName} ${g.parent.lastName}${g.relation ? ` (${g.relation})` : ""}`)
                            .join(", ")
                    }
                  />
                  <Field label="Created" value={formatDateTime(student.createdAt)} />
                </CardContent>
              </Card>

              <Card className="mt-4">
                <CardContent className="p-6">
                  <h3 className="text-sm font-semibold">Enrollment history</h3>
                  {student.enrollments.length === 0 ? (
                    <p className="mt-2 text-sm text-muted-foreground">
                      No enrollments yet.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-border">
                      {student.enrollments.map((e) => (
                        <li
                          key={e.id}
                          className="flex items-center justify-between py-2 text-sm"
                        >
                          <div>
                            <span className="font-medium">
                              {e.section.class.name} · {e.section.name}
                            </span>
                            {e.rollNo ? (
                              <span className="ml-2 text-xs text-muted-foreground">
                                Roll {e.rollNo}
                              </span>
                            ) : null}
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {e.academicYear.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="attendance" className="mt-4">
              <EmptyState
                title="Attendance arrives in Phase 2"
                description="Teachers will mark daily attendance. The student's monthly view will live here."
              />
            </TabsContent>

            <TabsContent value="fees" className="mt-4">
              <EmptyState
                title="Fees arrives in Phase 3"
                description="Fee structure, invoices, payments, and receipts will live here."
              />
            </TabsContent>

            <TabsContent value="exams" className="mt-4">
              <EmptyState
                title="Exams arrive in Phase 4"
                description="Marks per exam and the consolidated report card will live here."
              />
            </TabsContent>

            <TabsContent value="documents" className="mt-4">
              <EmptyState
                title="Documents live under Certificates"
                description="Bonafide, TC, character, and other issued certificates are managed on the Certificates page. Upload of arbitrary student documents will return in a later phase."
              />
              <div className="mt-3 text-center">
                <Link
                  href="/admin/students/certificates"
                  className="text-xs font-medium text-[#3a3530] underline-offset-4 hover:underline"
                >
                  Open Certificates →
                </Link>
              </div>
            </TabsContent>

            <TabsContent value="activity" className="mt-4">
              {activity.length === 0 ? (
                <EmptyState
                  title="No activity yet"
                  description="Every change to this profile is recorded here."
                />
              ) : (
                <Card>
                  <CardContent className="divide-y divide-border p-0">
                    {activity.map((a) => (
                      <div key={a.id} className="px-6 py-3">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{a.action}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(a.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          by {a.actorName ?? "system"}
                        </p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
