import { ClipboardListIcon, ClockIcon, CheckCircle2Icon, XCircleIcon, PhoneIcon, MailIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { SearchInput } from "@/components/search-input";
import { FilterSelect } from "@/components/filter-select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import type { InquiryStatus } from "@prisma/client";
import { listInquiries, inquiryStats, inquiryStatuses } from "@/server/inquiry/service";
import { formatDate } from "@/lib/format";
import { InquiryForm } from "./inquiry-form";
import { InquiryRowActions } from "./row-actions";

export const dynamic = "force-dynamic";

type Search = { q?: string; status?: string };

const STATUS_VARIANT: Record<InquiryStatus, "default" | "secondary" | "outline" | "destructive"> = {
  NEW: "default",
  CONTACTED: "secondary",
  FOLLOW_UP: "outline",
  CONVERTED: "default",
  CLOSED: "secondary",
};

const STATUS_LABEL: Record<InquiryStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  FOLLOW_UP: "Follow-up",
  CONVERTED: "Converted",
  CLOSED: "Closed",
};

export default async function InquiryPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const status = (inquiryStatuses as readonly string[]).includes(sp.status ?? "")
    ? (sp.status as InquiryStatus)
    : undefined;
  const [rows, stats] = await Promise.all([
    listInquiries({ q: sp.q, status }),
    inquiryStats(),
  ]);

  return (
    <>
      <PageHeader
        title="Inquiries"
        description="Walk-in, phone, email, web inquiries. Track status from new → converted or closed."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/reception", label: "Reception" },
          { label: "Inquiry" },
        ]}
        actions={<InquiryForm />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Total" value={stats.total} icon={ClipboardListIcon} />
        <StatCard label="New" value={stats.newCount} icon={ClockIcon} />
        <StatCard label="Follow-up" value={stats.followUp} icon={ClockIcon} />
        <StatCard label="Converted" value={stats.converted} icon={CheckCircle2Icon} />
        <StatCard label="Closed" value={stats.closed} icon={XCircleIcon} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SearchInput placeholder="Search by name, phone, email, child name" />
        <FilterSelect
          param="status"
          placeholder="All statuses"
          options={inquiryStatuses.map((s) => ({ value: s, label: STATUS_LABEL[s] }))}
        />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={ClipboardListIcon}
          title="No inquiries yet"
          description="Click New inquiry to log one from the reception desk."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Visitor</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Follow-up</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <p className="text-sm font-medium">{r.name}</p>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      {r.phone ? <span className="inline-flex items-center gap-1"><PhoneIcon className="size-3" />{r.phone}</span> : null}
                      {r.email ? <span className="inline-flex items-center gap-1"><MailIcon className="size-3" />{r.email}</span> : null}
                    </div>
                    {r.childName ? <p className="mt-0.5 text-[11px] text-muted-foreground">Child: {r.childName}</p> : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-[10px]">{r.purpose}</Badge>
                    {r.classOfInterest ? <p className="mt-0.5 text-[11px] text-muted-foreground">{r.classOfInterest}</p> : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-[10px]">{r.source}</Badge>
                  </TableCell>
                  <TableCell><Badge variant={STATUS_VARIANT[r.status]}>{STATUS_LABEL[r.status]}</Badge></TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDate(r.createdAt)}</TableCell>
                  <TableCell className="text-xs tabular-nums">{r.followUpAt ? formatDate(r.followUpAt) : "—"}</TableCell>
                  <TableCell>
                    <InquiryRowActions
                      inquiry={{
                        id: r.id,
                        name: r.name,
                        phone: r.phone,
                        email: r.email,
                        purpose: r.purpose,
                        classOfInterest: r.classOfInterest,
                        childName: r.childName,
                        source: r.source,
                        referredBy: r.referredBy,
                        notes: r.notes,
                        status: r.status,
                        assignedTo: r.assignedTo,
                        followUpAt: r.followUpAt,
                      }}
                    />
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
