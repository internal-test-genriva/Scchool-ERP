import { PlusIcon, CalendarDaysIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getCalendar, listHolidays } from "@/server/workday/service";
import { formatDate } from "@/lib/format";
import { HolidayForm } from "./holiday-form";
import { CalendarForm } from "./calendar-form";
import { DeleteHolidayButton } from "./delete-holiday-button";
import { YearPicker } from "./year-picker";

export const dynamic = "force-dynamic";

type Search = { year?: string };

const TYPE_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  GAZETTED: "default",
  RESTRICTED: "secondary",
  LOCAL: "outline",
  SCHOOL: "secondary",
  OTHER: "outline",
};

export default async function WorkdayPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const sp = await searchParams;
  const year = Number(sp.year) || new Date().getFullYear();

  const [holidays, calendar] = await Promise.all([
    listHolidays(year),
    getCalendar(year),
  ]);

  const offs = (calendar?.weeklyOffs as string[] | null) ?? ["SUN"];

  return (
    <>
      <PageHeader
        title="Workday management"
        description={`Holidays and weekly schedule for ${year}. Drives payroll's working-day count and the attendance grid.`}
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/staff", label: "Staff" },
          { label: "Workday" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <YearPicker year={year} />
            <HolidayForm trigger={<Button><PlusIcon className="size-4" />Add holiday</Button>} />
          </div>
        }
      />

      <CalendarForm
        year={year}
        initialOffs={offs}
        initialTotalDays={calendar?.totalWorkingDays ?? null}
      />

      {holidays.length === 0 ? (
        <EmptyState
          icon={CalendarDaysIcon}
          title={`No holidays added for ${year}`}
          description="Add national holidays, festivals, and school-specific holidays. They'll reduce payable working-days automatically."
        />
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Date</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {holidays.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-medium tabular-nums">{formatDate(h.date)}</TableCell>
                  <TableCell>{h.name}</TableCell>
                  <TableCell>
                    <Badge variant={TYPE_VARIANT[h.type] ?? "secondary"} className="text-[10px]">
                      {h.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{h.description ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <DeleteHolidayButton id={h.id} name={h.name} />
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
