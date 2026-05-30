import { StarIcon, EyeIcon, EyeOffIcon, AwardIcon } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/empty-state";
import { listTestimonials, testimonialStats } from "@/server/testimonial/service";
import { initials } from "@/lib/format";
import { TestimonialForm } from "./testimonial-form";
import { TestimonialActions } from "./row-actions";

export const dynamic = "force-dynamic";

export default async function TestimonialPage() {
  const [rows, stats] = await Promise.all([
    listTestimonials(),
    testimonialStats(),
  ]);

  return (
    <>
      <PageHeader
        title="Testimonials"
        description="Parent / student / alumni testimonials for the school website + brochures. Feature your best ones."
        crumbs={[
          { href: "/admin", label: "Admin" },
          { href: "/admin/reception", label: "Reception" },
          { label: "Testimonial" },
        ]}
        actions={<TestimonialForm />}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total" value={stats.total} icon={StarIcon} />
        <StatCard label="Published" value={stats.published} icon={EyeIcon} />
        <StatCard label="Featured" value={stats.featured} icon={AwardIcon} />
        <StatCard label="Avg rating" value={stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} / 5` : "—"} icon={StarIcon} />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={StarIcon}
          title="No testimonials yet"
          description="Add your first testimonial — parent quote, alumni success story, etc."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((t) => (
            <Card key={t.id} className={t.featured ? "ring-2 ring-amber-400" : ""}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="size-12">
                    {t.photoUrl ? <AvatarImage src={t.photoUrl} alt={t.name} /> : null}
                    <AvatarFallback>{initials(t.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{t.name}</p>
                    {t.designation ? (
                      <p className="truncate text-xs text-muted-foreground">{t.designation}</p>
                    ) : null}
                    <div className="mt-1 flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px]">{t.role}</Badge>
                      <span className="inline-flex items-center text-amber-500">
                        {Array.from({ length: t.rating }).map((_, i) => (
                          <StarIcon key={i} className="size-3 fill-current" />
                        ))}
                      </span>
                    </div>
                  </div>
                  <TestimonialActions
                    testimonial={{
                      id: t.id,
                      name: t.name,
                      role: t.role,
                      designation: t.designation,
                      photoUrl: t.photoUrl,
                      message: t.message,
                      rating: t.rating,
                      featured: t.featured,
                      published: t.published,
                      sortOrder: t.sortOrder,
                    }}
                  />
                </div>
                <blockquote className="border-l-2 border-border pl-3 text-sm italic text-muted-foreground">
                  &ldquo;{t.message}&rdquo;
                </blockquote>
                <div className="flex items-center justify-between text-xs">
                  {t.featured ? <Badge>★ Featured</Badge> : <span />}
                  {t.published ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <EyeIcon className="size-3" /> Published
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <EyeOffIcon className="size-3" /> Draft
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
