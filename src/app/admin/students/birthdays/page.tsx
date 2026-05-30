import { CakeIcon, PartyPopperIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DateJump } from "@/components/date-jump";
import { listBirthdaysForDay, listUpcomingBirthdays } from "@/server/birthday/service";
import { initials } from "@/lib/format";
import { WishButton } from "./wish-button";

export const dynamic = "force-dynamic";

type Search = { date?: string };

function todayISO() {
  const d = new Date();
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
}

export default async function BirthdaysPage({
  searchParams,
}: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const dateStr = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : todayISO();
  const date = new Date(`${dateStr}T00:00:00.000Z`);

  const [todays, upcoming] = await Promise.all([
    listBirthdaysForDay(date),
    listUpcomingBirthdays(date, 14),
  ]);

  return (
    <>
      <PageHeader
        title="Birthdays"
        description="Today's and upcoming student birthdays. Tap Wish to log a wish (per year)."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/students", label: "Students" },
          { label: "Birthdays" },
        ]}
        actions={<DateJump defaultDate={dateStr} basePath="/admin/students/birthdays" />}
      />

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <PartyPopperIcon className="size-4" />
          Today — {todays.length} birthday{todays.length === 1 ? "" : "s"}
        </h2>
        {todays.length === 0 ? (
          <EmptyState icon={CakeIcon} title="No birthdays today" description="Nothing to wish for today. Plan ahead with upcoming below." />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {todays.map((s) => {
              const name = `${s.firstName} ${s.lastName}`;
              return (
                <Card key={s.id}>
                  <CardContent className="flex items-center gap-3 p-4">
                    <Avatar className="size-12">
                      {s.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
                      <AvatarFallback>{initials(name)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">🎂 {name}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.admissionNo} · turns {s.age}
                      </p>
                    </div>
                    {s.wished ? (
                      <Badge variant="secondary">Wished</Badge>
                    ) : (
                      <WishButton studentId={s.id} name={name} />
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Upcoming (next 2 weeks)</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">No upcoming birthdays in the next 2 weeks.</p>
        ) : (
          <div className="space-y-3">
            {upcoming.map((day) => (
              <div key={day.date} className="rounded-lg border border-border bg-card p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {day.date}
                </p>
                <div className="flex flex-wrap gap-2">
                  {day.students.map((s) => {
                    const name = `${s.firstName} ${s.lastName}`;
                    return (
                      <div key={s.id} className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs">
                        <Avatar className="size-5">
                          {s.photoUrl ? <AvatarImage src={s.photoUrl} alt={name} /> : null}
                          <AvatarFallback className="text-[8px]">{initials(name)}</AvatarFallback>
                        </Avatar>
                        {name} <span className="text-muted-foreground">(turns {s.age})</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
