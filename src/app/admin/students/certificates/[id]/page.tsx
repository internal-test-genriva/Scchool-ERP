import { notFound } from "next/navigation";
import { getCertificate } from "@/server/student-certificate/service";
import { getSchoolSettings } from "@/server/settings/service";
import { formatDate } from "@/lib/format";
import { PrintButton } from "../../id-cards/print/print-button";

export const dynamic = "force-dynamic";

export default async function CertificateViewPage({
  params,
}: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [cert, school] = await Promise.all([getCertificate(id), getSchoolSettings()]);
  if (!cert) notFound();

  const enrol = cert.student.enrollments[0];
  const yearName = enrol?.academicYear.name ?? "—";

  const kindLabel: Record<string, string> = {
    BONAFIDE: "Bonafide Certificate",
    TRANSFER: "Transfer Certificate",
    CHARACTER: "Character Certificate",
    LEAVING: "Leaving Certificate",
    CONDUCT: "Conduct Certificate",
    OTHER: "Certificate",
  };

  return (
    <div className="bg-white p-6 text-black print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <h1 className="text-xl font-semibold">{kindLabel[cert.kind]}</h1>
        <PrintButton />
      </div>

      <div className="mx-auto max-w-3xl border-2 border-slate-300 p-10 print:border-0" style={{ minHeight: "27cm" }}>
        <header className="mb-8 flex items-center gap-3 border-b-2 border-slate-300 pb-4">
          {school.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={school.logoUrl} alt="" className="h-16 w-16 object-contain" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded bg-slate-200 text-xs font-bold">
              {school.shortName ?? school.schoolName.slice(0, 2)}
            </div>
          )}
          <div className="flex-1">
            <h2 className="text-2xl font-bold">{school.schoolName}</h2>
            {school.address ? <p className="text-sm text-slate-600">{school.address}</p> : null}
            <p className="text-xs text-slate-600">
              {school.phone ? `Tel: ${school.phone} ` : ""}{school.email ? `· ${school.email}` : ""}
            </p>
          </div>
        </header>

        <div className="mb-4 flex items-center justify-between text-xs text-slate-600">
          <span>Serial: <strong className="text-black">{cert.serialNo}</strong></span>
          <span>Date: <strong className="text-black">{formatDate(cert.issueDate)}</strong></span>
        </div>

        <h3 className="mb-6 text-center text-xl font-bold tracking-wider underline">
          {kindLabel[cert.kind]}
        </h3>

        <p className="whitespace-pre-wrap text-justify text-sm leading-7">
          {cert.body}
        </p>

        <div className="mt-16 flex items-end justify-between text-xs">
          <div>
            <p className="text-slate-600">Academic Year: {yearName}</p>
            {cert.purpose ? <p className="text-slate-600">Purpose: {cert.purpose}</p> : null}
          </div>
          <div className="text-right">
            <div className="mb-2 h-12 border-b border-slate-400" />
            <p className="font-medium">{cert.issuedBy ?? school.principal ?? "Principal"}</p>
            <p className="text-slate-600">Signature & Seal</p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: A4; margin: 12mm; }
        }
      `}</style>
    </div>
  );
}
