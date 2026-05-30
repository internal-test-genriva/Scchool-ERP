import { notFound } from "next/navigation";
import Link from "next/link";
import {
  BookOpenIcon,
  WalletIcon,
  GraduationCapIcon,
  UsersIcon,
  BriefcaseIcon,
  FileIcon,
  TrendingUpIcon,
  BuildingIcon,
  PencilIcon,
  PlusIcon,
  MailIcon,
  PhoneIcon,
  CheckCircle2Icon,
  ExternalLinkIcon,
  LandmarkIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { StaffMonthCalendar } from "@/components/staff-month-calendar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getStaff,
  getStaffActivity,
  listAllSubjects,
  listAllStaffBrief,
} from "@/server/staff/service";
import { listDepartmentsBrief } from "@/server/department/service";
import {
  getStaffMonth,
  summariseMonth,
} from "@/server/staff-attendance/service";
import { listPayrollsForStaff } from "@/server/payroll/service";
import { listReviews } from "@/server/performance/service";
import { getStaffBalances } from "@/server/leave-balance/service";
import { listApplications } from "@/server/leave-application/service";
import { listBankAccounts } from "@/server/bank-account/service";
import { listFamilyMembers } from "@/server/family-member/service";
import { listQualifications } from "@/server/qualification/service";
import { listExperiences } from "@/server/experience/service";
import { listStaffDocuments } from "@/server/staff-document/service";
import { listLoansForStaff, loanSummary } from "@/server/loan/service";
import { listAdjustmentsForStaff } from "@/server/payroll-adjustment/service";
import {
  listPermissionsWithGrants,
  defaultGrantsFor,
} from "@/server/permission/service";
import {
  formatDate,
  formatDateTime,
  formatINR,
  initials,
} from "@/lib/format";
import { StaffForm } from "../staff-form";
import { ReviewForm } from "../performance/review-form";
import { ProfileNav } from "./profile-nav";
import { BankAccountForm } from "./tabs/bank-account-form";
import { FamilyMemberForm } from "./tabs/family-form";
import { QualificationForm } from "./tabs/qualification-form";
import { ExperienceForm } from "./tabs/experience-form";
import { DocumentForm } from "./tabs/document-form";
import { DeleteRowButton } from "./tabs/delete-buttons";
import { SeparateForm } from "../left/separate-form";
import { ReactivateButton } from "../left/reactivate-button";

export const dynamic = "force-dynamic";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const RATING_LABEL: Record<string, string> = {
  EXCEEDS: "Exceeds",
  MEETS: "Meets",
  PARTIALLY_MEETS: "Partial",
  NEEDS_IMPROVEMENT: "Needs work",
};
const RATING_COLOR: Record<string, string> = {
  EXCEEDS: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  MEETS: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  PARTIALLY_MEETS: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  NEEDS_IMPROVEMENT: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {description ? (
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  const isEmpty = value === null || value === undefined || value === "";
  return (
    <div>
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm">{isEmpty ? <span className="text-muted-foreground">—</span> : value}</p>
    </div>
  );
}

export default async function StaffDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const tab = sp.tab ?? "general";

  // Always-needed data for the header card
  const [staff, subjects, departments, allStaff] = await Promise.all([
    getStaff(id),
    listAllSubjects(),
    listDepartmentsBrief(),
    listAllStaffBrief(),
  ]);
  if (!staff) notFound();

  const name = `${staff.firstName} ${staff.lastName}`;
  const grossPaise =
    staff.basicSalaryPaise + staff.hraPaise + staff.allowancesPaise;

  return (
    <>
      <PageHeader
        title={name}
        description={`${staff.employeeNo} · ${staff.designation}`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: name },
        ]}
        actions={
          <StaffForm
            mode="edit"
            subjects={subjects}
            departments={departments}
            staff={{
              id: staff.id,
              title: staff.title,
              firstName: staff.firstName,
              middleName: staff.middleName,
              lastName: staff.lastName,
              displayName: staff.displayName,
              designation: staff.designation,
              email: staff.user.email,
              phone: staff.phone,
              phone2: staff.phone2,
              joinDate: staff.joinDate,
              resignationDate: staff.resignationDate,
              leftDate: staff.leftDate,
              qualifications: staff.qualifications,
              photoUrl: staff.photoUrl,
              status: staff.status,
              subjectIds: staff.subjects.map((ss) => ss.subjectId),
              departmentId: staff.departmentId,
              basicSalaryPaise: staff.basicSalaryPaise,
              hraPaise: staff.hraPaise,
              allowancesPaise: staff.allowancesPaise,
              dob: staff.dob,
              gender: staff.gender,
              birthPlace: staff.birthPlace,
              bloodGroup: staff.bloodGroup,
              motherTongue: staff.motherTongue,
              religion: staff.religion,
              nationality: staff.nationality,
              address: staff.address,
              fatherName: staff.fatherName,
              motherName: staff.motherName,
              spouseName: staff.spouseName,
              pan: staff.pan,
              aadhaar: staff.aadhaar,
              uan: staff.uan,
              epfNumber: staff.epfNumber,
              esiNumber: staff.esiNumber,
              professionalTaxBracket: staff.professionalTaxBracket,
            }}
            trigger={
              <Button variant="outline">
                <PencilIcon className="size-4" />
                Edit profile
              </Button>
            }
          />
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        {staff.status === "INACTIVE" || staff.separationDate ? (
          <ReactivateButton staffId={staff.id} staffName={name} />
        ) : (
          <SeparateForm
            staffId={staff.id}
            staffName={name}
            trigger={
              <Button size="sm" variant="outline">
                Separate (mark left)
              </Button>
            }
          />
        )}
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <Card className="lg:w-72">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <Avatar className="size-24">
              {staff.photoUrl ? <AvatarImage src={staff.photoUrl} alt={name} /> : null}
              <AvatarFallback className="text-xl">{initials(name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-base font-semibold">{staff.displayName ?? name}</p>
              <p className="text-xs text-muted-foreground">{staff.employeeNo}</p>
            </div>
            <Badge variant={staff.status === "ACTIVE" ? "default" : "secondary"}>
              {staff.status.replace("_", " ")}
            </Badge>
            {staff.deletedAt ? <Badge variant="destructive">Deleted</Badge> : null}
            <p className="text-xs text-muted-foreground">{staff.designation}</p>
            {staff.department ? (
              <Link
                href="/admin/staff/departments"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <BuildingIcon className="size-3" />
                {staff.department.name}
              </Link>
            ) : null}

            <div className="mt-4 w-full space-y-2 border-t border-border pt-4 text-left">
              {staff.user.email ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <MailIcon className="size-3 shrink-0" />
                  <span className="truncate">{staff.user.email}</span>
                </div>
              ) : null}
              {staff.phone ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <PhoneIcon className="size-3 shrink-0" />
                  <span>{staff.phone}</span>
                </div>
              ) : null}
            </div>

            <div className="mt-4 w-full rounded-md border border-border p-3 text-left">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Gross salary
              </p>
              <p className="mt-1 text-lg font-semibold">{formatINR(grossPaise)}</p>
              <p className="text-[10px] text-muted-foreground">
                Basic {formatINR(staff.basicSalaryPaise)} · HRA {formatINR(staff.hraPaise)} ·
                Allow. {formatINR(staff.allowancesPaise)}
              </p>
            </div>
          </CardContent>
        </Card>

        <ProfileNav staffId={staff.id} defaultTabId="general" />

        <div className="min-w-0 flex-1 space-y-4">
          <TabContent tab={tab} staff={staff} allStaff={allStaff} />
        </div>
      </div>
    </>
  );
}

type StaffWithIncludes = NonNullable<Awaited<ReturnType<typeof getStaff>>>;
type StaffBrief = Awaited<ReturnType<typeof listAllStaffBrief>>;

async function TabContent({
  tab,
  staff,
  allStaff,
}: {
  tab: string;
  staff: StaffWithIncludes;
  allStaff: StaffBrief;
}) {
  switch (tab) {
    case "general":     return <GeneralTab staff={staff} />;
    case "family":      return <FamilyTab staff={staff} />;
    case "qual":        return <QualTab staff={staff} />;
    case "exam":        return <ComingSoonTab title="Competitive exams" phase="Phase 3" />;
    case "exp":         return <ExperienceTab staff={staff} />;
    case "bank":        return <BankTab staff={staff} />;
    case "documents":   return <DocumentsTab staff={staff} />;
    case "subjects":    return <SubjectsTab staff={staff} />;
    case "academic":    return <AcademicSummaryTab staff={staff} />;
    case "salary":      return <SalaryTab staff={staff} />;
    case "transport":   return <ComingSoonTab title="Transport" phase="Phase 3" description="Bus route + stop assignment lands with the Transportation module." />;
    case "attendance":  return <AttendanceTab staff={staff} />;
    case "leave":       return <LeaveTab staff={staff} />;
    case "payroll":     return <PayrollTab staff={staff} />;
    case "loans":       return <LoansTab staff={staff} />;
    case "adjustments": return <AdjustmentsTab staff={staff} />;
    case "performance": return <PerformanceTab staff={staff} allStaff={allStaff} />;
    case "permissions": return <PermissionsTab />;
    case "devices":     return <ComingSoonTab title="Devices" phase="Phase 4" description="Login session + biometric punch device registry lands later." />;
    case "security":    return <ComingSoonTab title="Security" phase="Phase 4" description="Password change, 2FA, and session revoke lands later." />;
    case "activity":    return <ActivityTab staff={staff} />;
    default:            return <GeneralTab staff={staff} />;
  }
}

function GeneralTab({ staff }: { staff: StaffWithIncludes }) {
  return (
    <>
      <SectionHeader
        title="General details"
        description="Identity, contact, personal & family quick fields. Use Edit profile to change."
      />
      <Card>
        <CardContent className="space-y-6 p-6">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Identity</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="Title" value={staff.title} />
              <Field label="Display name" value={staff.displayName} />
              <Field label="Employee number" value={staff.employeeNo} />
              <Field label="First name" value={staff.firstName} />
              <Field label="Middle name" value={staff.middleName} />
              <Field label="Last name" value={staff.lastName} />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contact</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="Email" value={staff.user.email} />
              <Field label="Mobile" value={staff.phone} />
              <Field label="Alternate phone" value={staff.phone2} />
              <Field label="Address" value={staff.address ? <span className="whitespace-pre-wrap">{staff.address}</span> : null} />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Employment</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="Designation" value={staff.designation} />
              <Field label="Department" value={staff.department?.name} />
              <Field label="Status" value={<Badge variant={staff.status === "ACTIVE" ? "default" : "secondary"}>{staff.status.replace("_", " ")}</Badge>} />
              <Field label="Join date" value={formatDate(staff.joinDate)} />
              <Field label="Resignation date" value={formatDate(staff.resignationDate)} />
              <Field label="Left date" value={formatDate(staff.leftDate)} />
              <Field
                label="Qualifications (summary)"
                value={staff.qualifications ? <span className="whitespace-pre-wrap">{staff.qualifications}</span> : null}
              />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Personal</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="Date of birth" value={formatDate(staff.dob)} />
              <Field label="Gender" value={staff.gender} />
              <Field label="Birth place" value={staff.birthPlace} />
              <Field label="Blood group" value={staff.bloodGroup} />
              <Field label="Mother tongue" value={staff.motherTongue} />
              <Field label="Religion" value={staff.religion} />
              <Field label="Nationality" value={staff.nationality} />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Family (quick)</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="Father" value={staff.fatherName} />
              <Field label="Mother" value={staff.motherName} />
              <Field label="Spouse" value={staff.spouseName} />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Statutory</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="PAN" value={staff.pan} />
              <Field label="Aadhaar" value={staff.aadhaar} />
              <Field label="UAN" value={staff.uan} />
              <Field label="EPF #" value={staff.epfNumber} />
              <Field label="ESI #" value={staff.esiNumber} />
              <Field label="Professional tax" value={staff.professionalTaxBracket} />
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">System</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3">
              <Field label="Created" value={formatDateTime(staff.createdAt)} />
              <Field label="Last updated" value={formatDateTime(staff.updatedAt)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

async function FamilyTab({ staff }: { staff: StaffWithIncludes }) {
  const members = await listFamilyMembers(staff.id);
  return (
    <>
      <SectionHeader
        title="Family details"
        description="Relations, dependants, emergency contacts."
        action={
          <FamilyMemberForm
            mode="create"
            staffId={staff.id}
            trigger={<Button><PlusIcon className="size-4" />Add member</Button>}
          />
        }
      />
      {members.length === 0 ? (
        <EmptyState icon={UsersIcon} title="No family members recorded" description="Add family members for emergency contact + dependant tracking." />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {members.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{m.name}</p>
                    <p className="text-xs text-muted-foreground">{m.relation}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <FamilyMemberForm
                      mode="edit"
                      staffId={staff.id}
                      member={m}
                      trigger={<Button variant="ghost" size="icon" aria-label="Edit"><PencilIcon className="size-4" /></Button>}
                    />
                    <DeleteRowButton kind="family" id={m.id} staffId={staff.id} label={m.name} />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <Field label="DOB" value={formatDate(m.dob)} />
                  <Field label="Occupation" value={m.occupation} />
                  <Field label="Phone" value={m.phone} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {m.isDependent ? <Badge variant="secondary">Dependent</Badge> : null}
                  {m.isEmergencyContact ? <Badge variant="default">Emergency</Badge> : null}
                </div>
                {m.notes ? <p className="mt-2 whitespace-pre-wrap text-xs text-muted-foreground">{m.notes}</p> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

async function QualTab({ staff }: { staff: StaffWithIncludes }) {
  const rows = await listQualifications(staff.id);
  return (
    <>
      <SectionHeader
        title="Educational qualifications"
        description="Degrees, certificates, scores."
        action={
          <QualificationForm
            mode="create"
            staffId={staff.id}
            trigger={<Button><PlusIcon className="size-4" />Add</Button>}
          />
        }
      />
      {rows.length === 0 ? (
        <EmptyState icon={GraduationCapIcon} title="No qualifications yet" description="Add academic degrees with year + percentage." />
      ) : (
        <div className="space-y-3">
          {rows.map((q) => (
            <Card key={q.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{q.degree}{q.specialization ? ` · ${q.specialization}` : ""}</p>
                    <p className="text-xs text-muted-foreground">
                      {[q.institution, q.board].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <QualificationForm
                      mode="edit"
                      staffId={staff.id}
                      qualification={q}
                      trigger={<Button variant="ghost" size="icon" aria-label="Edit"><PencilIcon className="size-4" /></Button>}
                    />
                    <DeleteRowButton kind="qual" id={q.id} staffId={staff.id} label={q.degree} />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <Field label="Year" value={q.yearOfPassing} />
                  <Field label="Score / %" value={q.percentage !== null ? `${q.percentage}%` : null} />
                  <Field
                    label="Certificate"
                    value={q.documentUrl ? (
                      <Link href={q.documentUrl} target="_blank" className="inline-flex items-center gap-1 hover:underline">
                        View <ExternalLinkIcon className="size-3" />
                      </Link>
                    ) : null}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

async function ExperienceTab({ staff }: { staff: StaffWithIncludes }) {
  const rows = await listExperiences(staff.id);
  return (
    <>
      <SectionHeader
        title="Work experience"
        description="Previous (and current) jobs."
        action={
          <ExperienceForm
            mode="create"
            staffId={staff.id}
            trigger={<Button><PlusIcon className="size-4" />Add</Button>}
          />
        }
      />
      {rows.length === 0 ? (
        <EmptyState icon={BriefcaseIcon} title="No experience recorded" description="Add prior employment to build the career history." />
      ) : (
        <ol className="relative space-y-3 border-l border-border pl-6">
          {rows.map((e) => (
            <li key={e.id} className="relative">
              <span className="absolute -left-[29px] mt-1.5 flex size-3 items-center justify-center rounded-full border border-border bg-card">
                <span className="size-1.5 rounded-full bg-foreground" />
              </span>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{e.designation}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.organization}{e.location ? ` · ${e.location}` : ""}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatDate(e.fromDate)} — {e.isCurrent ? "Present" : formatDate(e.toDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <ExperienceForm
                        mode="edit"
                        staffId={staff.id}
                        experience={e}
                        trigger={<Button variant="ghost" size="icon" aria-label="Edit"><PencilIcon className="size-4" /></Button>}
                      />
                      <DeleteRowButton kind="exp" id={e.id} staffId={staff.id} label={e.organization} />
                    </div>
                  </div>
                  {e.responsibilities ? (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{e.responsibilities}</p>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

async function BankTab({ staff }: { staff: StaffWithIncludes }) {
  const accounts = await listBankAccounts(staff.id);
  return (
    <>
      <SectionHeader
        title="Bank accounts"
        description="Used for payroll. Mark one as primary."
        action={
          <BankAccountForm
            mode="create"
            staffId={staff.id}
            trigger={<Button><PlusIcon className="size-4" />Add account</Button>}
          />
        }
      />
      {accounts.length === 0 ? (
        <EmptyState icon={LandmarkIcon} title="No bank accounts on file" description="Add one so payroll has a target account." />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {accounts.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{a.bankName}</p>
                    <p className="text-xs text-muted-foreground">{a.branch ?? "—"}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {a.isPrimary ? <Badge variant="default">Primary</Badge> : null}
                    <BankAccountForm
                      mode="edit"
                      staffId={staff.id}
                      account={a}
                      trigger={<Button variant="ghost" size="icon" aria-label="Edit"><PencilIcon className="size-4" /></Button>}
                    />
                    <DeleteRowButton kind="bank" id={a.id} staffId={staff.id} label={a.bankName} />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <Field label="Account holder" value={a.accountHolderName} />
                  <Field label="Account number" value={a.accountNumber} />
                  <Field label="IFSC" value={a.ifsc} />
                </div>
                {a.notes ? <p className="mt-2 text-xs text-muted-foreground">{a.notes}</p> : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

async function DocumentsTab({ staff }: { staff: StaffWithIncludes }) {
  const docs = await listStaffDocuments(staff.id);
  return (
    <>
      <SectionHeader
        title="Documents"
        description="ID proofs, certificates, contracts. Paste a URL for now."
        action={
          <DocumentForm
            staffId={staff.id}
            trigger={<Button><PlusIcon className="size-4" />Add document</Button>}
          />
        }
      />
      {docs.length === 0 ? (
        <EmptyState icon={FileIcon} title="No documents uploaded" description="Drop any URL — Aadhaar, PAN, appointment letter, training certificates." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {docs.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-3 px-6 py-3">
                <div className="min-w-0">
                  <Link href={d.url} target="_blank" className="block truncate text-sm font-medium hover:underline">
                    {d.label}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {d.category} · {formatDate(d.uploadedAt)}
                  </p>
                </div>
                <DeleteRowButton kind="doc" id={d.id} staffId={staff.id} label={d.label} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

function SubjectsTab({ staff }: { staff: StaffWithIncludes }) {
  return (
    <>
      <SectionHeader
        title="Subject allocation"
        description="Subjects this staff member is allowed to teach. Edit from the staff form."
      />
      {staff.subjects.length === 0 ? (
        <EmptyState icon={BookOpenIcon} title="No subjects assigned" description="Use Edit profile to allocate subjects." />
      ) : (
        <div className="flex flex-wrap gap-2">
          {staff.subjects.map((ss) => (
            <Badge key={ss.subjectId} variant="secondary" className="px-3 py-1.5">
              {ss.subject.name}
              <span className="ml-1 text-[10px] text-muted-foreground">{ss.subject.code}</span>
            </Badge>
          ))}
        </div>
      )}
    </>
  );
}

function SalaryTab({ staff }: { staff: StaffWithIncludes }) {
  const gross = staff.basicSalaryPaise + staff.hraPaise + staff.allowancesPaise;
  return (
    <>
      <SectionHeader
        title="Salary structure"
        description="Used as the basis for monthly payroll. Edit from the staff form."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Basic</p><p className="mt-1 text-xl font-semibold">{formatINR(staff.basicSalaryPaise)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">HRA</p><p className="mt-1 text-xl font-semibold">{formatINR(staff.hraPaise)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Allowances</p><p className="mt-1 text-xl font-semibold">{formatINR(staff.allowancesPaise)}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Gross</p><p className="mt-1 text-xl font-semibold">{formatINR(gross)}</p></CardContent></Card>
      </div>
      <Button variant="outline" asChild>
        <Link href="/admin/staff/payroll">Open payroll →</Link>
      </Button>
    </>
  );
}

function AcademicSummaryTab({ staff }: { staff: StaffWithIncludes }) {
  return (
    <>
      <SectionHeader title="Academic summary" description="Classes you're class teacher of and subjects allocated." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card><CardContent className="p-5"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Class teacher of</p><p className="mt-1 text-xl font-semibold">{staff.classTeacherOf.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Subjects allocated</p><p className="mt-1 text-xl font-semibold">{staff.subjects.length}</p></CardContent></Card>
      </div>
      {staff.classTeacherOf.length === 0 ? (
        <EmptyState title="Not a class teacher" description="This staff member isn't currently the class teacher of any section." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {staff.classTeacherOf.map((s) => (
              <div key={s.id} className="flex items-center justify-between px-6 py-3 text-sm">
                <span className="font-medium">{s.class.name} · {s.name}</span>
                <span className="text-xs text-muted-foreground">{s.academicYear.name}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

async function AttendanceTab({ staff }: { staff: StaffWithIncludes }) {
  const today = new Date();
  const year = today.getUTCFullYear();
  const monthZero = today.getUTCMonth();
  const rows = await getStaffMonth(staff.id, year, monthZero);
  const summary = summariseMonth(rows);
  const monthLabel = `${MONTH_NAMES[monthZero]} ${year}`;
  const byDate: Record<string, "PRESENT" | "ABSENT" | "HALF_DAY" | "ON_LEAVE" | "HOLIDAY"> = {};
  for (const r of rows) {
    const iso = new Date(r.date).toISOString().slice(0, 10);
    byDate[iso] = r.status;
  }
  return (
    <>
      <SectionHeader title="Attendance" description={`${monthLabel} · ${summary.marked} days marked`} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Card><CardContent className="p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Present</p><p className="mt-1 text-xl font-semibold">{summary.present}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Absent</p><p className="mt-1 text-xl font-semibold">{summary.absent}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Half day</p><p className="mt-1 text-xl font-semibold">{summary.halfDay}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">On leave</p><p className="mt-1 text-xl font-semibold">{summary.onLeave}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Holiday</p><p className="mt-1 text-xl font-semibold">{summary.holiday}</p></CardContent></Card>
      </div>
      <StaffMonthCalendar year={year} monthZero={monthZero} byDate={byDate} />
      <Button variant="outline" asChild>
        <Link href="/admin/staff/attendance">Mark attendance →</Link>
      </Button>
    </>
  );
}

async function LeaveTab({ staff }: { staff: StaffWithIncludes }) {
  const yearNow = new Date().getFullYear();
  const [balances, apps] = await Promise.all([
    getStaffBalances(staff.id, yearNow),
    listApplications({ staffId: staff.id, pageSize: 20 }),
  ]);
  return (
    <>
      <SectionHeader title="Leave" description={`Balances + history for ${yearNow}`} />
      {balances.length === 0 ? (
        <EmptyState title="No leave quotas for this year" description="Assign quotas from Staff → Leave → Assign." />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {balances.map((b) => (
            <Card key={b.leaveTypeId}>
              <CardContent className="p-4">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{b.leaveTypeCode}</p>
                <p className="mt-1 text-xs text-muted-foreground">{b.leaveTypeName}</p>
                <p className={
                  b.available < 0 ? "mt-2 text-2xl font-semibold tabular-nums text-rose-600"
                  : b.available < 1 ? "mt-2 text-2xl font-semibold tabular-nums text-amber-600"
                  : "mt-2 text-2xl font-semibold tabular-nums"
                }>{b.available}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">
                  {b.allocated + b.carriedForward} alloc · {b.taken} used
                  {b.pending > 0 ? ` · ${b.pending} pending` : ""}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <div>
        <p className="text-sm font-semibold">Recent applications</p>
        {apps.rows.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No applications yet.</p>
        ) : (
          <div className="mt-2 overflow-hidden rounded-lg border border-border bg-card">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Type</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead className="text-right">Days</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {apps.rows.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell><Badge variant="secondary">{a.leaveType.code}</Badge></TableCell>
                    <TableCell className="text-sm">
                      {formatDate(a.fromDate)}
                      {a.fromDate.getTime() !== a.toDate.getTime() ? <> → {formatDate(a.toDate)}</> : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{a.daysCount}</TableCell>
                    <TableCell>
                      <Badge variant={a.status === "APPROVED" ? "default" : a.status === "REJECTED" ? "destructive" : a.status === "CANCELLED" ? "outline" : "secondary"}>
                        {a.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </>
  );
}

const PAY_VARIANT: Record<"DRAFT" | "APPROVED" | "PAID" | "CANCELLED", "default" | "secondary" | "outline" | "destructive"> = {
  DRAFT: "secondary",
  APPROVED: "default",
  PAID: "outline",
  CANCELLED: "destructive",
};

async function PayrollTab({ staff }: { staff: StaffWithIncludes }) {
  const rows = await listPayrollsForStaff(staff.id);
  return (
    <>
      <SectionHeader title="Payroll history" description="One row per month — generated from the Payroll page." />
      {rows.length === 0 ? (
        <EmptyState icon={WalletIcon} title="No payroll generated yet" description="Go to Staff → Payroll → Generate to create monthly rows." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Net</TableHead>
                <TableHead className="text-right">Days</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Paid on</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{MONTH_NAMES[p.month - 1]} {p.year}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatINR(p.netPaise)}</TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground tabular-nums">{p.presentDays}/{p.workingDays}</TableCell>
                  <TableCell><Badge variant={PAY_VARIANT[p.status]}>{p.status}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground">{p.paidAt ? formatDate(p.paidAt) : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

async function PerformanceTab({
  staff,
  allStaff,
}: {
  staff: StaffWithIncludes;
  allStaff: StaffBrief;
}) {
  const reviews = await listReviews({ staffId: staff.id });
  return (
    <>
      <SectionHeader
        title="Performance"
        description={`${reviews.length} review${reviews.length === 1 ? "" : "s"}`}
        action={
          <ReviewForm
            staff={allStaff}
            presetStaffId={staff.id}
            trigger={<Button size="sm"><PlusIcon className="size-3.5" />Add review</Button>}
          />
        }
      />
      {reviews.length === 0 ? (
        <EmptyState icon={TrendingUpIcon} title="No reviews yet" description="Add the first review using the button above." />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <Card key={r.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Badge variant="secondary" className="mr-2">{r.period}</Badge>
                    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${RATING_COLOR[r.rating]}`}>
                      {RATING_LABEL[r.rating]}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                </div>
                {r.strengths ? (
                  <div className="mt-3">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Strengths</p>
                    <p className="mt-1 text-sm">{r.strengths}</p>
                  </div>
                ) : null}
                {r.improvements ? (
                  <div className="mt-2">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Areas to improve</p>
                    <p className="mt-1 text-sm">{r.improvements}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}

async function PermissionsTab() {
  const role = "TEACHER" as const;
  const defaults = defaultGrantsFor(role);
  const allPermissions = await listPermissionsWithGrants();
  const own = allPermissions
    .filter((p) => defaults.includes(p.key) || p.extraRoles.includes(role))
    .map((p) => p.key);

  return (
    <>
      <SectionHeader
        title="Role & permission"
        description={`Effective permissions for the ${role.toLowerCase()} role.`}
        action={
          <Button variant="outline" asChild>
            <Link href="/admin/staff/roles">Manage role grants →</Link>
          </Button>
        }
      />
      <Card>
        <CardContent className="p-5">
          <p className="text-xs text-muted-foreground">
            Role: <Badge variant="default">{role}</Badge>
          </p>
          <div className="mt-4 space-y-1.5">
            {allPermissions.map((p) => {
              const granted = own.includes(p.key);
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 ${granted ? "bg-emerald-500/5" : "opacity-50"}`}
                >
                  <div>
                    <p className="font-mono text-xs">{p.key}</p>
                    <p className="text-xs text-muted-foreground">{p.description}</p>
                  </div>
                  {granted ? (
                    <CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" />
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

async function ActivityTab({ staff }: { staff: StaffWithIncludes }) {
  const activity = await getStaffActivity(staff.id);
  return (
    <>
      <SectionHeader title="Activity log" description="Every audited mutation involving this staff member." />
      {activity.length === 0 ? (
        <EmptyState title="No activity yet" description="Every change to this profile is recorded here." />
      ) : (
        <Card>
          <CardContent className="divide-y divide-border p-0">
            {activity.map((a) => (
              <div key={a.id} className="px-6 py-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{a.action}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span>
                </div>
                <p className="text-xs text-muted-foreground">by {a.actorName ?? "system"}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}

const LOAN_VARIANT: Record<"REQUESTED" | "APPROVED" | "DISBURSED" | "CLOSED" | "CANCELLED", "default" | "secondary" | "outline" | "destructive"> = {
  REQUESTED: "secondary",
  APPROVED: "default",
  DISBURSED: "outline",
  CLOSED: "outline",
  CANCELLED: "destructive",
};

async function LoansTab({ staff }: { staff: StaffWithIncludes }) {
  const loans = await listLoansForStaff(staff.id);
  return (
    <>
      <SectionHeader
        title="Loans & advances"
        description="Salary advances and loans. Use the Loans section to create one."
        action={
          <Button variant="outline" asChild>
            <Link href="/admin/staff/loans">Manage loans →</Link>
          </Button>
        }
      />
      {loans.length === 0 ? (
        <EmptyState icon={LandmarkIcon} title="No loans on file" description="No salary advance or loan recorded for this staff member." />
      ) : (
        <div className="space-y-3">
          {loans.map((l) => {
            const sum = loanSummary(l);
            return (
              <Card key={l.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{formatINR(l.principalPaise)}</p>
                      <p className="text-xs text-muted-foreground">
                        EMI {formatINR(l.emiPaise)} · {l.tenureMonths} months
                      </p>
                    </div>
                    <Badge variant={LOAN_VARIANT[l.status]}>{l.status}</Badge>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-emerald-500" style={{ width: `${sum.progress}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {sum.progress}% · {formatINR(sum.repaidPaise)} repaid
                    </span>
                  </div>
                  {l.reason ? (
                    <p className="mt-2 text-xs text-muted-foreground">{l.reason}</p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}

async function AdjustmentsTab({ staff }: { staff: StaffWithIncludes }) {
  const rows = await listAdjustmentsForStaff(staff.id);
  return (
    <>
      <SectionHeader
        title="Payroll adjustments"
        description="One-off bonuses, reimbursements and deductions for this staff."
        action={
          <Button variant="outline" asChild>
            <Link href="/admin/staff/adjustments">Manage all →</Link>
          </Button>
        }
      />
      {rows.length === 0 ? (
        <EmptyState title="No adjustments yet" description="Bonuses, reimbursements and one-off deductions will appear here." />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Kind</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>For</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <Badge variant={r.kind === "DEDUCTION" ? "destructive" : "default"}>{r.kind}</Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {r.kind === "DEDUCTION" ? "-" : "+"}{formatINR(r.amountPaise)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {MONTH_NAMES[r.month - 1]} {r.year}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-sm text-muted-foreground" title={r.reason}>
                    {r.reason}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.status === "APPLIED" ? "outline" : r.status === "CANCELLED" ? "destructive" : "secondary"}>
                      {r.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

function ComingSoonTab({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description?: string;
}) {
  return (
    <>
      <SectionHeader title={title} />
      <EmptyState
        title={`${title} arrives in ${phase}`}
        description={description ?? "This tab is on the roadmap. The structure is ready — the implementation lands in a focused turn."}
      />
    </>
  );
}
