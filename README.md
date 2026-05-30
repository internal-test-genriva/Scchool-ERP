# School ERP

Web-based ERP for a single K-12 school. Built with Next.js 16, Prisma 6, PostgreSQL, Auth.js v5, and shadcn/ui.

## Status

**Phase 0** ✅ Scaffold, auth, role guards, basic dashboards
**Phase 1** ✅ Foundation CRUD: Academic Years, Classes/Sections, Students, Staff, dashboard, reusable component system

### What's working

- **Role-aware app shell** with sidebar grouped by section, top bar with command palette (Ctrl/⌘+K), theme toggle (light / dark / system), user menu, mobile drawer.
- **Academic Years** — CRUD, set-active switcher, audit logged.
- **Classes & Sections** — drill into a class → section CRUD with class-teacher assignment + capacity + enrollment count, with progress badge.
- **Students** — server-paginated DataTable with search + class/section/status filters, drawer-based create/edit, auto-generated admission number, soft delete + restore, detail page with 6 tabs (Overview, Attendance, Fees, Exams, Documents, Activity), CSV template download.
- **Staff** — paginated table with search + designation/status filters, drawer create/edit, subject multi-select chips, soft delete with class-teacher safety check, detail page (Overview / Subjects / Classes / Activity).
- **Dashboard** — live KPI cards (counts from DB), recent activity from the audit log, quick actions, role-aware sidebar.
- **Audit log** — every mutation in the system writes to `AuditLog` with actor, before/after JSON.
- **Toast notifications** — global Sonner-based toaster.
- **Empty states, skeletons, confirm dialogs** as reusable primitives.

### What's next (Phase 2+)

Attendance, Timetable, Fees, Exams, Notices, file-upload pipeline (S3/R2 adapter), CSV import implementation, Recharts on dashboard.

## Local setup

### 1. Install PostgreSQL and create a database

```bash
createdb school_erp
# Windows: pgAdmin or the PostgreSQL installer to create a database called school_erp
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env and set DATABASE_URL + AUTH_SECRET
```

Generate an `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

### 3. Push the schema and seed realistic demo data

```bash
npm run db:push     # create / sync tables
npm run db:seed     # admin + 12 classes + 36 sections + 8 subjects + ~30 staff + ~240 students
```

### 4. Run the dev server

```bash
npm run dev
```

Open <http://localhost:3000> → **Sign in** with:

- Admin: `admin@school.local` / `changeme`
- Teachers: `emp0001@staff.local` / `emp0001` (same pattern for emp0002…emp0030)
- Students: `adm00001@students.local` / `adm00001` (same pattern for adm00002…adm00240)

## Project layout

```
src/
  app/
    page.tsx                            # landing
    login/                              # auth UI
    admin/                              # ADMIN layout + pages
      page.tsx                          # dashboard
      academic-years/                   # CRUD + active switcher
      classes/                          # list classes
        [id]/                           # sections under one class
      students/                         # list + filters + drawer + import
        [id]/                           # student detail (tabs)
      staff/                            # list + drawer + status
        [id]/                           # staff detail (tabs)
    teacher|student|parent/             # other role portals (stubs)
    api/auth/[...nextauth]/route.ts

  auth.ts                               # NextAuth config (Credentials + JWT)

  components/
    ui/                                 # shadcn primitives (base-ui based)
    nav/
      sidebar.tsx                       # role-aware sidebar
      topbar.tsx                        # theme toggle + user menu + ⌘K
      mobile-nav.tsx                    # mobile drawer
      command-palette.tsx               # ⌘K command bar
      theme-toggle.tsx
      user-menu.tsx
    shell.tsx                           # role layout wrapper
    page-header.tsx
    stat-card.tsx
    data-table.tsx                      # TanStack Table wrapper
    pagination.tsx
    search-input.tsx                    # debounced URL-synced search
    filter-select.tsx                   # URL-synced filter dropdown
    confirm-dialog.tsx                  # destructive action confirm
    empty-state.tsx
    multi-select-chips.tsx              # chips multi-select
    providers/
      theme-provider.tsx                # next-themes wrapper

  lib/
    db.ts                               # Prisma client singleton
    nav.ts                              # role → sidebar item map
    env.ts                              # zod-validated env loader
    logger.ts                           # JSON structured logger
    format.ts                           # money / date / initials helpers
    utils.ts                            # cn() from shadcn

  server/
    auth/guard.ts                       # requireSession / requireRole
    audit/log.ts                        # recordAudit(actor, action, before, after)
    settings/service.ts                 # SchoolSettings singleton
    academic-year/service.ts            # AY CRUD + setActive
    class-section/service.ts            # Classes + Sections + teacher lookup
    student/service.ts                  # paginated list, CRUD, audit
    staff/service.ts                    # paginated list, CRUD, audit

prisma/
  schema.prisma                         # full data model
  seed.ts                               # realistic demo seed
```

## Architecture

- **UI** = Server Components by default; only forms / dropdowns / dialogs are Client.
- **Mutations** = Server Actions (`actions.ts` next to each page), all guarded by `requireRole` and wrapped with `recordAudit`.
- **Domain** = `src/server/<feature>/service.ts`. **Prisma access never happens outside services.**
- **Validation** = Zod schemas live inside service modules, exported and reused by Server Actions.
- **Pagination/filter/search** = URL state. Pages read `searchParams`, pass to service, render.
- **Audit log** writes happen inside service-layer mutations using `recordAudit(...)`. Actor is pulled from the current session automatically.

## Scripts

| Script               | What it does                                  |
|----------------------|-----------------------------------------------|
| `npm run dev`        | Start Next.js dev server                      |
| `npm run build`      | Production build (TypeScript checked)         |
| `npm run lint`       | ESLint                                        |
| `npm run db:generate`| Regenerate Prisma client                      |
| `npm run db:push`    | Sync schema to database (no migration files)  |
| `npm run db:migrate` | Create a migration                            |
| `npm run db:studio`  | Open Prisma Studio                            |
| `npm run db:seed`    | Realistic demo data (idempotent)              |
