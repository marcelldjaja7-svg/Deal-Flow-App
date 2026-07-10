# Roadmap

## Overview

This roadmap defines phased delivery for the ERP Sales & Deals Tracker. Each phase builds on the previous, delivering usable value early while progressing toward the full vision.

**Guiding principles:**
- Ship MVP quickly to replace daily Excel workflow
- Add integrations incrementally (import before cloud sync)
- Defer multi-user complexity until core features are stable
- Maintain Excel compatibility throughout

---

## Phase Summary

| Phase | Name | Focus | Key Deliverables |
|-------|------|-------|------------------|
| **MVP** | Core Tracker | Replace Excel for daily use | Deals, line items, supplier pipeline, backlog, deliveries, XLSX import/export |
| **v1.1** | Connected | Excel sync + email | Cloud two-way sync, email daily summary, full analytics |
| **v1.2** | Insights | WhatsApp + advanced analytics | WhatsApp summary, PDF export, saved views, velocity metrics |
| **v2** | Team | Collaboration | Multi-user, roles, audit trail, document attachments |

---

## MVP — Core Tracker

**Goal:** A functional web app that replaces daily Excel usage for deal tracking, with import/export to maintain Excel compatibility.

### Features

#### Deals Management
- [ ] Create, read, update, delete deals
- [ ] All core fields: company, PIC, contact, location, inquiry, brand, progress, status
- [ ] Deal list table view with sorting and filtering
- [ ] Deal kanban view with drag-and-drop stage changes
- [ ] Deal detail slide-over panel
- [ ] Quick-add deal modal
- [ ] Bulk status update

#### Line Items
- [ ] Add/edit/delete line items per deal
- [ ] Fields: brand, item name, qty, unit price, amount, total
- [ ] Auto-calculate amount and total
- [ ] Auto-sum deal total from line items

#### Supplier Pipeline
- [ ] Supplier items per deal (sub-panel in deal detail)
- [ ] Global supplier pipeline view
- [ ] Status flow: waiting_quote → po_issued → on_delivery → delivered
- [ ] Status summary cards
- [ ] Filter by status, supplier, deal

#### Backlog
- [ ] Add deal to backlog with reason and priority
- [ ] Backlog queue view
- [ ] Promote to active (remove from backlog)
- [ ] Backlog count on dashboard

#### Deliveries
- [ ] Upcoming deliveries view
- [ ] Severity bands: overdue, due this week, due next week
- [ ] Configurable alert window (7/14/30 days)
- [ ] Nav badge for overdue + due-this-week count
- [ ] Delivery period capture on won/order_received

#### Dashboard
- [ ] KPI cards: open deals, won this month, win rate, backlog count
- [ ] Upcoming deliveries widget (top 5)
- [ ] Backlog highlights widget (top 5)
- [ ] Basic pipeline funnel (deal count by stage)

#### Excel Import/Export
- [ ] XLSX file upload import
- [ ] Column mapping UI with defaults
- [ ] XLSX export matching Excel layout
- [ ] Import/export sync log

#### UI Foundation
- [ ] App shell: sidebar nav, top bar, content area
- [ ] Design system tokens (light mode)
- [ ] Core components: buttons, inputs, tables, cards, modals, slide-over
- [ ] Status pills for progress and supplier status
- [ ] Empty states and loading skeletons
- [ ] Basic search by company name

#### Settings
- [ ] General: timezone, currency, date format
- [ ] Pipeline stage customization (labels)
- [ ] Data: import, export

### Technical Scope

- **Frontend:** Next.js 14+ (App Router), React, Tailwind CSS, shadcn/ui
- **Backend:** Next.js API routes or separate Node/Express API
- **Database:** PostgreSQL (production) or SQLite (local dev)
- **ORM:** Prisma or Drizzle
- **Tables:** TanStack Table
- **Charts:** Recharts (basic funnel only)
- **Excel:** SheetJS (xlsx) for import/export
- **Auth:** None (single-user, local deployment)

### Acceptance Criteria

- [ ] User can create a deal with line items and see correct totals
- [ ] User can track supplier pipeline status per deal
- [ ] User can move deals to backlog and promote back
- [ ] User can see upcoming deliveries with overdue highlighting
- [ ] User can import existing Excel file and export back
- [ ] Dashboard shows accurate KPIs
- [ ] App loads in < 3 seconds with 500 deals

### Out of Scope (MVP)

- Cloud Excel sync
- Email/WhatsApp notifications
- Full analytics page
- Dark mode
- Multi-user
- Document attachments
- Saved views
- Duplicate detection
- Follow-up reminders

---

## v1.1 — Connected

**Goal:** Live Excel sync and automated email summaries to reduce manual data transfer and enable proactive pipeline management.

### Features

#### Cloud Excel Sync
- [ ] Microsoft Graph OAuth integration
- [ ] Connect OneDrive/SharePoint workbook
- [ ] Two-way sync with conflict resolution modal
- [ ] Scheduled sync (every 15 minutes)
- [ ] Manual "Sync Now" button
- [ ] Sync status and log in Settings
- [ ] "Open in Excel" deep link

#### Email Daily Summary
- [ ] Notification settings UI
- [ ] Configure: recipients, time, timezone, depth
- [ ] HTML email template with pipeline snapshot
- [ ] Sections: deliveries, backlog, suppliers, follow-ups
- [ ] "Send test" button
- [ ] Cron job for scheduled send
- [ ] Notification log

#### Full Analytics Page
- [ ] Pipeline funnel chart (count + value)
- [ ] Won vs lost trend (monthly)
- [ ] Revenue by brand chart
- [ ] Date range filter
- [ ] Export to Excel

#### Enhanced Deal Features
- [ ] Follow-up reminders (next_action_date, next_action_note)
- [ ] Follow-up widget on dashboard
- [ ] Duplicate detection on deal create
- [ ] Activity timeline in deal detail
- [ ] Win/loss reason codes

#### UI Enhancements
- [ ] Dark mode toggle
- [ ] Global search (Cmd+K)
- [ ] Improved empty states

### Technical Additions

- **Microsoft Graph:** OAuth 2.0, token refresh, workbook API
- **Email:** Resend or SendGrid integration
- **Cron:** node-cron or Vercel Cron
- **Encryption:** Token storage at rest

### Acceptance Criteria

- [ ] User can connect Excel workbook and sync bidirectionally
- [ ] Conflicts show resolution modal
- [ ] Daily email arrives at configured time
- [ ] Analytics page shows accurate charts
- [ ] Duplicate warning appears on similar deal create

### Out of Scope (v1.1)

- WhatsApp notifications
- PDF export
- Saved views
- Pipeline velocity
- Supplier scorecard
- Multi-user

---

## v1.2 — Insights

**Goal:** WhatsApp notifications and advanced analytics for deeper pipeline insights.

### Features

#### WhatsApp Daily Summary
- [ ] Twilio or Meta Cloud API integration
- [ ] WhatsApp number configuration
- [ ] Plain-text summary message
- [ ] Message template approval (Meta)
- [ ] Enable/disable toggle
- [ ] "Send test" button

#### Advanced Analytics
- [ ] Pipeline velocity: avg days per stage
- [ ] Bottleneck identification
- [ ] Supplier performance scorecard
- [ ] On-time delivery percentage
- [ ] Average quote turnaround
- [ ] Backlog aging chart
- [ ] Win/loss reason breakdown

#### Saved Views
- [ ] Save current filters/sort/columns as named view
- [ ] Load saved views from dropdown
- [ ] Default views: "Hot deals", "Stuck at quoting"
- [ ] Delete saved views

#### Export Enhancements
- [ ] PDF analytics snapshot export
- [ ] Scheduled weekly export (optional)

#### UX Polish
- [ ] Keyboard shortcuts (N, E, Esc, ?)
- [ ] Shortcut help modal
- [ ] Improved micro-interactions
- [ ] Supplier items stuck > N days highlighting

### Technical Additions

- **WhatsApp:** Twilio SDK or Meta Cloud API
- **PDF:** react-pdf or puppeteer for analytics export
- **Saved views:** JSON storage in database

### Acceptance Criteria

- [ ] WhatsApp summary delivers when enabled
- [ ] Pipeline velocity shows accurate avg days per stage
- [ ] Supplier scorecard calculates on-time %
- [ ] User can save and load filter views
- [ ] PDF export matches analytics page

### Out of Scope (v1.2)

- Multi-user
- Roles and permissions
- Document attachments
- Full audit log

---

## v2 — Team

**Goal:** Enable team collaboration with user accounts, roles, and full audit trail.

### Features

#### Multi-User Authentication
- [ ] User registration and login
- [ ] Password reset flow
- [ ] Session management
- [ ] Optional: SSO (Google, Microsoft)

#### Roles and Permissions

| Role | Permissions |
|------|-------------|
| Admin | Full access, user management, settings |
| Editor | Create, edit, delete deals; view all |
| Viewer | Read-only access to all data |

- [ ] Role assignment per user
- [ ] Permission checks on all mutations
- [ ] UI hides actions based on role

#### Audit Trail
- [ ] Log all mutations with actor (user ID)
- [ ] Global audit log view in Settings
- [ ] Filter by user, entity, date range
- [ ] Export audit log

#### Document Attachments
- [ ] Upload PO, quotes, contracts per deal
- [ ] File storage (S3, Cloudflare R2, or local)
- [ ] Preview PDF/images in app
- [ ] Download attachments

#### Team Features
- [ ] Assignee field on deals and backlog items
- [ ] "My deals" filter
- [ ] Activity feed (team-wide recent changes)
- [ ] @mentions in notes (optional)

#### Enhanced Notifications
- [ ] Per-user notification preferences
- [ ] Notify on deal assignment
- [ ] Notify on mention

### Technical Additions

- **Auth:** NextAuth.js, Clerk, or custom JWT
- **Storage:** S3-compatible for attachments
- **Audit:** Append-only audit log table

### Acceptance Criteria

- [ ] Multiple users can log in with different roles
- [ ] Viewer cannot edit deals
- [ ] All changes logged with user attribution
- [ ] User can attach and view documents on deals
- [ ] Assignee filter shows correct deals

---

## Future Considerations (Post-v2)

These features are not scheduled but documented for potential future phases:

| Feature | Description |
|---------|-------------|
| Mobile app | Native iOS/Android or PWA |
| API access | Public REST/GraphQL API for integrations |
| Custom fields | User-defined fields on deals |
| Workflow automation | Triggers and actions (e.g., auto-move to backlog after N days) |
| Reporting builder | Custom report templates |
| Integrations | CRM (Salesforce, HubSpot), accounting (QuickBooks) |
| AI insights | Deal scoring, churn prediction, quote suggestions |
| Multi-currency | Full currency conversion support |
| Localization | Multi-language UI |

---

## Dependencies

```mermaid
flowchart LR
    MVP --> v1_1
    v1_1 --> v1_2
    v1_2 --> v2
    
    subgraph MVP
        Deals
        LineItems
        Suppliers
        Backlog
        Deliveries
        XLSX
    end
    
    subgraph v1_1
        CloudSync
        Email
        Analytics
    end
    
    subgraph v1_2
        WhatsApp
        Velocity
        SavedViews
    end
    
    subgraph v2
        MultiUser
        Roles
        Audit
        Attachments
    end
```

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Excel sync complexity | Start with import/export; cloud sync in v1.1 with conflict UI |
| WhatsApp template approval delays | Use Twilio sandbox for testing; document Meta approval process |
| Scope creep | Strict phase boundaries; defer nice-to-haves to next phase |
| Performance with large datasets | Index key columns; paginate tables; lazy load charts |
| Single-user assumption limits adoption | Design data model with user_id nullable; add in v2 |

---

## Success Metrics

| Phase | Metric | Target |
|-------|--------|--------|
| MVP | Daily active use | User tracks all deals in app |
| MVP | Excel import success | 95% of rows import without error |
| v1.1 | Sync reliability | 99% sync success rate |
| v1.1 | Email delivery | 99% delivery within 5 min of schedule |
| v1.2 | WhatsApp delivery | 95% delivery (accounting for opt-outs) |
| v2 | Team adoption | 3+ active users within 30 days |

---

## Getting Started

To begin implementation:

1. Review [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) for feature details
2. Review [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for UI specifications
3. Review [DATA_MODEL.md](DATA_MODEL.md) for schema and migrations
4. Start with MVP features in order: database → API → UI shell → deals CRUD → remaining modules
5. Use Cursor with these docs as context for AI-assisted development

**Suggested first sprint (MVP):**
1. Project setup (Next.js, Tailwind, shadcn/ui, Prisma)
2. Database schema and migrations
3. App shell and navigation
4. Deals CRUD (API + table view)
5. Deal detail panel
6. Line items
7. Dashboard KPIs
