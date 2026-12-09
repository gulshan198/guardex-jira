# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are **anyone at Guardex** who tracks internal work. Engineering and ops are included; they are not the only audience. They open this tool to plan and move company work.

Customers are not users.

## Product Purpose

guardex-jira is Guardex’s internal task management system. Staff sign in, open a project list, work from a kanban of every task, and open a kanban for one project.

Success means a manager can create a project and assign tasks, a member can create a task that is assigned to them, and a customer never signs in.

## Positioning

Guardex’s own task management system for company-wide internal work, kept inside Guardex and closed to customers. It is not the customer webapp and not ops_panel.

## Operating Context

- Guardex staff use it to track internal work across the company, not only product engineering or site operations.
- The working model is projects and kanban boards: a board of every task, and a board scoped to one project.
- The customer console (site oversight and alerts) and ops_panel (site configuration) are different products. This tool does not replace them.
- The app in this repo is a Next.js dev server (`pnpm dev`).

## Capabilities and Constraints

Confirmed:

- Company-wide. Not limited to engineering or ops.
- Internal Guardex staff only. Customers never sign in.
- Current app shell: Next.js 16 (App Router), React 19, Tailwind 4, TypeScript, pnpm.
- Screens: sign in, dashboard, project list, kanban of all tasks, kanban for one project, task page, settings.
- Desktop uses a collapsible sidebar (Dashboard, Projects, Tasks, Settings). Phones use a bottom navigation bar.
- A manager can create and edit a project, choose who can access it, set ordered task stages, and assign a task to someone with access.
- A member sees only projects shared with them. A member can create a task on those projects. That task is assigned to them. A member can edit a task assigned to them.
- A task has a rich-text description, attachments, a stage lifecycle strip, and its own page. Comments are threaded and can carry their own attachments.
- Until the interface is settled, accounts, projects, and tasks are sample data, labeled as sample. They are not real Guardex staff or work.

Open / undecided:

- Whether sign-in shares Guardex identity (email or SSO) with other internal tools.
- Whether this must stay a separately deployed app from the customer webapp and ops_panel. The repo is separate today; that was not confirmed as a durable rule.
- Whether work links to customer projects, sites, cameras, or alerts.
- Sprints, epics, custom workflows, notifications, and any permissions beyond the manager and member rules above.
- A product name other than the repo name guardex-jira.
- A formal accessibility standard.

## Brand Commitments

- Company name: **Guardex**.
- Working name: **guardex-jira** (repository and package name). No separate product name was chosen.
- Visual system matches the Guardex console: red `#ea384c`, the Guardex wordmark, a white top bar, a secondary nav with a red underline, and white cards on a light gray field. Light and dark themes both ship.

## Evidence on Hand

- Login, the project list, and both kanban boards use local sample data. Names and tasks are invented for the interface and must stay labeled as sample.
- **Do not fabricate** customers, tickets, team members, testimonials, benchmarks, or pricing.
- `webapp/PRODUCT.md` and `ops_panel/PRODUCT.md` in the Guardex monorepo describe other products. The monorepo root `Readme.md` is outdated and is not truth for this app.

## Product Principles

1. **Company-wide internal work** — anyone at Guardex can track work here, not only one function.
2. **Projects and boards** — a project list, a board of every task, and a board for one project.
3. **Staff only** — customers never enter this workspace.
4. **Inside Guardex** — the workspace belongs to Guardex.
5. **One shared tracker** — product work and the rest of company work live in the same system.
