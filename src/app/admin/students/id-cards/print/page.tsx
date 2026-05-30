import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSchoolSettings } from "@/server/settings/service";
import { getActiveAcademicYear } from "@/server/academic-year/service";
import { PrintButton } from "./print-button";

export const dynamic = "force-dynamic";

type Search = { sectionId?: string; kind?: string };

export default async function PrintIdCardsPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const kind = sp.kind === "PARENT" || sp.kind === "TRANSPORT" ? sp.kind : "STUDENT";
  const sectionId = sp.sectionId;
  if (!sectionId) notFound();

  const [school, activeYear] = await Promise.all([getSchoolSettings(), getActiveAcademicYear()]);
  if (!activeYear) notFound();

  const enrollments = await db.studentEnrollment.findMany({
    where: { sectionId, academicYearId: activeYear.id },
    include: {
      student: {
        include: {
          transports: {
            include: { route: true, stop: true },
            where: { OR: [{ toDate: null }, { toDate: { gte: new Date() } }] },
            take: 1,
          },
        },
      },
      section: { include: { class: true } },
    },
    orderBy: { student: { firstName: "asc" } },
  });

  return (
    <div className="bg-white p-6 text-black print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="text-xl font-semibold">
          {kind === "PARENT" ? "Parent" : kind === "TRANSPORT" ? "Transport" : "Student"} ID cards · {enrollments.length} cards
        </h1>
        <PrintButton />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 print:grid-cols-2">
        {enrollments.map((e) => {
          const s = e.student;
          const t = s.transports[0];
          const name = `${s.firstName} ${s.lastName}`;
          return (
            <div
              key={s.id}
              className="break-inside-avoid rounded-md border-2 border-slate-300 p-3"
              style={{ width: "8.6cm", minHeight: "5.4cm" }}
            >
              <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
                {school.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={school.logoUrl} alt="" className="h-8 w-8 object-contain" />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-slate-200 text-[10px] font-bold">
                    {school.shortName ?? school.schoolName.slice(0, 2)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold">{school.schoolName}</p>
                  {school.address ? <p className="truncate text-[9px] text-slate-600">{school.address}</p> : null}
                </div>
                <span className="ml-auto rounded bg-slate-900 px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-white">
                  {kind === "PARENT" ? "Parent" : kind === "TRANSPORT" ? "Transport" : "Student"}
                </span>
              </div>

              <div className="mt-2 flex gap-3">
                {s.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.photoUrl}
                    alt={name}
                    className="h-20 w-16 border border-slate-300 object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-16 items-center justify-center border border-slate-300 bg-slate-100 text-xs text-slate-500">
                    Photo
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-0.5 text-[10px]">
                  <p className="text-[12px] font-bold leading-tight">{name}</p>
                  <p><span className="text-slate-600">Adm:</span> {s.admissionNo}</p>
                  <p><span className="text-slate-600">Class:</span> {e.section.class.name} · {e.section.name}</p>
                  {s.rollNo ? <p><span className="text-slate-600">Roll:</span> {s.rollNo}</p> : null}
                  {s.dob ? <p><span className="text-slate-600">DOB:</span> {new Date(s.dob).toLocaleDateString("en-IN")}</p> : null}
                  {s.bloodGroup ? <p><span className="text-slate-600">Blood:</span> {s.bloodGroup}</p> : null}
                  {kind === "PARENT" && s.fatherName ? <p><span className="text-slate-600">Father:</span> {s.fatherName}</p> : null}
                  {kind === "PARENT" && s.guardianPhone ? <p><span className="text-slate-600">Phone:</span> {s.guardianPhone}</p> : null}
                  {kind === "TRANSPORT" && t ? (
                    <>
                      <p><span className="text-slate-600">Route:</span> {t.route.name}</p>
                      <p><span className="text-slate-600">Stop:</span> {t.stop.name}</p>
                      {t.stop.pickupTime ? <p><span className="text-slate-600">Pickup:</span> {t.stop.pickupTime}</p> : null}
                    </>
                  ) : null}
                </div>
              </div>

              <div className="mt-2 flex items-end justify-between border-t border-slate-200 pt-1 text-[9px] text-slate-600">
                <span>{activeYear.name}</span>
                <span>{school.phone ?? ""}</span>
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 6mm; }
          body { background: white; }
        }
      `}</style>
    </div>
  );
}
