# Design System — SAP × Apple

## 1. Design Philosophy

### 1.1 Vision

Blend **SAP Fiori's enterprise information density** with **Apple's consumer-grade clarity and polish**. The result is a professional tool that feels powerful without feeling overwhelming — every pixel serves a business purpose.

### 1.2 Principles

| Principle | SAP Influence | Apple Influence |
|-----------|---------------|-----------------|
| **Clarity** | Structured data tables, clear labels | Generous whitespace, readable typography |
| **Efficiency** | High information density in lists | Minimal chrome, focus on content |
| **Consistency** | Standardized components, predictable patterns | Cohesive visual language, smooth transitions |
| **Restraint** | Functional color use (status only) | No decorative gradients or playful elements |
| **Accessibility** | Keyboard navigation, ARIA labels | Sufficient contrast, scalable text |

### 1.3 Anti-Patterns (Avoid)

- Playful illustrations or mascot characters
- Gradient backgrounds or glassmorphism effects
- Rounded "bubbly" UI beyond subtle corner radii
- Overly casual copy ("Hey there!", "Oops!")
- Empty white pages with a single button
- Inconsistent spacing or arbitrary font sizes

---

## 2. Design Tokens

### 2.1 Color Palette

#### Light Mode (Default)

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-bg-primary` | `#FFFFFF` | Cards, panels, modals |
| `--color-bg-secondary` | `#F5F5F7` | Page background, sidebar |
| `--color-bg-tertiary` | `#E8E8ED` | Hover states, dividers |
| `--color-text-primary` | `#1D1D1F` | Headings, primary content |
| `--color-text-secondary` | `#6E6E73` | Labels, metadata, placeholders |
| `--color-text-tertiary` | `#AEAEB2` | Disabled, hints |
| `--color-accent` | `#0071E3` | Primary actions, links, focus rings |
| `--color-accent-hover` | `#0077ED` | Button hover |
| `--color-border` | `#D2D2D7` | Borders, dividers |
| `--color-border-subtle` | `#E8E8ED` | Table row dividers |

#### Dark Mode

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-bg-primary` | `#1C1C1E` | Cards, panels |
| `--color-bg-secondary` | `#000000` | Page background |
| `--color-bg-tertiary` | `#2C2C2E` | Hover states |
| `--color-text-primary` | `#F5F5F7` | Headings, content |
| `--color-text-secondary` | `#A1A1A6` | Labels, metadata |
| `--color-text-tertiary` | `#636366` | Disabled |
| `--color-accent` | `#0A84FF` | Primary actions |
| `--color-border` | `#38383A` | Borders |
| `--color-border-subtle` | `#2C2C2E` | Subtle dividers |

#### Semantic Colors (Both Modes)

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--color-success` | `#34C759` | `#30D158` | Won, delivered, completed |
| `--color-warning` | `#FF9500` | `#FF9F0A` | Due soon, attention needed |
| `--color-danger` | `#FF3B30` | `#FF453A` | Overdue, lost, errors |
| `--color-info` | `#007AFF` | `#0A84FF` | Informational badges |

#### Status Pill Colors

| Status | Background | Text |
|--------|------------|------|
| Inquiry | `#E8F4FD` / `#1A3A4A` | `#0071E3` / `#64D2FF` |
| Quoting | `#FFF8E6` / `#3D3000` | `#B8860B` / `#FFD60A` |
| Negotiation | `#F3E8FF` / `#2D1F3D` | `#7C3AED` / `#BF5AF2` |
| Order Received | `#E6F9EE` / `#0D3320` | `#34C759` / `#30D158` |
| Won | `#D1FAE5` / `#064E3B` | `#059669` / `#6EE7B7` |
| In Delivery | `#DBEAFE` / `#1E3A5F` | `#2563EB` / `#93C5FD` |
| Completed | `#F3F4F6` / `#374151` | `#6B7280` / `#D1D5DB` |
| Lost | `#FEE2E2` / `#450A0A` | `#DC2626` / `#FCA5A5` |

*Format: light mode / dark mode*

### 2.2 Typography

**Font stack:**
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```

| Token | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| `--text-xs` | 11px | 400 | 16px | Table headers, badges, timestamps |
| `--text-sm` | 13px | 400 | 18px | Secondary labels, metadata |
| `--text-base` | 14px | 400 | 20px | Body text, table cells |
| `--text-md` | 16px | 500 | 24px | Section titles, card headers |
| `--text-lg` | 20px | 600 | 28px | Page titles |
| `--text-xl` | 24px | 600 | 32px | Dashboard greeting |
| `--text-kpi` | 28px | 600 | 36px | KPI card values |

**Letter spacing:** `-0.01em` for headings ≥ 16px.

### 2.3 Spacing

Base unit: **4px**

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | 4px | Tight inline gaps |
| `--space-2` | 8px | Icon gaps, compact padding |
| `--space-3` | 12px | Input padding, small card padding |
| `--space-4` | 16px | Standard padding, section gaps |
| `--space-5` | 20px | Card padding |
| `--space-6` | 24px | Section margins |
| `--space-8` | 32px | Large section gaps |
| `--space-10` | 40px | Page top padding |
| `--space-12` | 48px | Major section breaks |

### 2.4 Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 4px | Badges, small chips |
| `--radius-md` | 8px | Buttons, inputs, cards |
| `--radius-lg` | 12px | Modals, large cards |
| `--radius-full` | 9999px | Avatars, circular buttons |

### 2.5 Shadows

| Token | Value | Usage |
|-------|-------|-------|
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle elevation |
| `--shadow-md` | `0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)` | Cards, dropdowns |
| `--shadow-lg` | `0 4px 12px rgba(0,0,0,0.10)` | Modals, slide-over panels |
| `--shadow-focus` | `0 0 0 3px rgba(0,113,227,0.3)` | Focus rings |

### 2.6 Transitions

| Token | Value | Usage |
|-------|-------|-------|
| `--transition-fast` | `150ms ease` | Hover states, toggles |
| `--transition-base` | `200ms ease` | Panel slides, modals |
| `--transition-slow` | `300ms ease` | Page transitions |

---

## 3. Layout

### 3.1 App Shell

```
┌─────────────────────────────────────────────────────────────┐
│ ┌─────────┐ ┌─────────────────────────────────────────────┐ │
│ │         │ │ Top Bar: Search | Notifications | User      │ │
│ │         │ ├─────────────────────────────────────────────┤ │
│ │ Sidebar │ │                                             │ │
│ │  Nav    │ │              Main Content Area              │ │
│ │         │ │                                             │ │
│ │         │ │                                             │ │
│ └─────────┘ └─────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

**Dimensions:**
- Sidebar expanded: 240px
- Sidebar collapsed: 64px (icons only)
- Top bar height: 56px
- Content max-width: none (fluid); inner content padding: 24px
- Slide-over panel width: 480px (deal detail), 640px (wide forms)

### 3.2 Sidebar Navigation

- App name at top: **Deal Flow**
- **Operations:** Dashboard, Deals
- **Master Data:** Customers, Suppliers (directory), Products
- **Operations:** Supplier Pipeline, Backlog, Deliveries (with nav badges)
- Settings at bottom, separated by divider
- Nav items with consistent stroke icons + label
- Active state: left accent bar + light background
- Badge counts on Deliveries, Backlog, and Supplier Pipeline items
- **Mobile (< md):** Sidebar hidden; hamburger in top bar opens slide-in drawer with overlay

### 3.3 Top Bar

- Left: Breadcrumb or page title
- Center: Global search (expands on focus, `Cmd+K` shortcut hint)
- Right: Notification bell (daily summary preview), date filter (on dashboard/analytics), user menu

### 3.4 Content Area Patterns

| Pattern | Usage |
|---------|-------|
| **Page header** | Title + primary action button (right-aligned) |
| **Filter bar** | Below header: search, dropdowns, view toggles |
| **Card grid** | KPI cards, dashboard widgets (responsive: 1–4 columns) |
| **Data table** | Full-width lists with sticky header |
| **Split view** | Table left + detail panel right (optional) |

---

## 4. Components

### 4.1 Buttons

| Variant | Style | Usage |
|---------|-------|-------|
| **Primary** | Filled accent bg, white text | Main CTAs: Save, Create, Sync |
| **Secondary** | Border, transparent bg | Cancel, secondary actions |
| **Ghost** | No border, text only | Tertiary actions, table row actions |
| **Danger** | Red filled or outlined | Delete, destructive actions |

**Sizes:** `sm` (28px), `md` (36px, default), `lg` (44px)

**States:** default, hover, active, disabled, loading (spinner)

### 4.2 Inputs

- Height: 36px (md), 32px (sm)
- Border: 1px `--color-border`
- Focus: `--shadow-focus`
- Label above input, 13px secondary text
- Helper text below, 11px tertiary
- Error state: red border + error message

**Types:** text, email, tel, number, date, textarea, select, combobox (searchable select)

### 4.3 Data Table

Enterprise-grade table component:

- Sticky header row
- Sortable columns (click header, arrow indicator)
- Row hover: `--color-bg-tertiary`
- Selected row: accent tint background
- Checkbox column for bulk selection
- Row actions: icon buttons on hover (edit, delete)
- Pagination: bottom bar with page size selector
- Empty state: centered message + CTA
- Loading: skeleton rows (5 rows default)

**Column types:**
- Text (left-aligned)
- Number/currency (right-aligned, monospace optional)
- Date (formatted, sortable)
- Status pill (centered)
- Actions (right-aligned, icon buttons)

### 4.4 Status Pills

Pill-shaped badges for progress and supplier status.

```
┌──────────────┐
│ ● Quoting    │  ← 11px text, 4px vertical padding, 8px horizontal
└──────────────┘
```

- Dot indicator (optional) matching pill color
- Rounded full (`--radius-full`)
- Non-interactive by default; dropdown variant for inline edit

### 4.5 Cards

```
┌─────────────────────────────────────┐
│ Card Title              [Action]   │  ← 16px medium, optional action
├─────────────────────────────────────┤
│                                     │
│ Content area                        │
│                                     │
└─────────────────────────────────────┘
```

- Background: `--color-bg-primary`
- Border: 1px `--color-border-subtle` (optional)
- Shadow: `--shadow-md`
- Radius: `--radius-lg`
- Padding: 20px

**KPI Card variant:**
```
┌─────────────────────┐
│ Open Deals          │  ← 13px secondary
│ 47                  │  ← 28px bold
│ $1.2M total value   │  ← 13px secondary
│ ▲ 12% vs last month │  ← 11px, green/red
└─────────────────────┘
```

### 4.6 Modals

- Centered overlay with backdrop blur (4px)
- Max-width: 480px (standard), 640px (wide)
- Header: title + close button
- Body: scrollable if needed
- Footer: right-aligned buttons (Cancel, Primary)

### 4.7 Slide-Over Panel

- Slides from right
- Width: 480px (standard), 640px (wide)
- Backdrop: semi-transparent, click to close
- Header: entity name + close button + actions
- Body: scrollable sections
- Used for: deal detail, quick edit forms

### 4.8 Toast Notifications

- Position: bottom-right
- Auto-dismiss: 4s (success), 6s (error), persistent (action required)
- Types: success (green), error (red), info (blue), warning (amber)
- Structure: icon + message + optional action link

### 4.9 Dropdown Menu

- Trigger: button or icon button
- Menu: white/dark bg, shadow-lg, radius-md
- Items: 36px height, hover bg
- Dividers between groups
- Keyboard: arrow navigation, Enter to select, Esc to close

### 4.10 Charts

Use Recharts or similar with custom theme:

- Colors: accent + semantic palette
- Grid lines: `--color-border-subtle`, dashed
- Axis labels: 11px secondary text
- Tooltips: card style with shadow
- No 3D effects or heavy gradients
- Responsive: stack on mobile

**Chart types:**
- Bar (vertical, horizontal)
- Line (trends)
- Funnel (pipeline stages)
- Donut (win/loss, status breakdown)

### 4.11 Empty States

```
┌─────────────────────────────────────┐
│                                     │
│         [Minimal Icon]              │
│                                     │
│     No deals in backlog yet         │  ← 16px medium
│     Move blocked deals here to      │  ← 14px secondary
│     keep your pipeline focused.     │
│                                     │
│         [+ Add to Backlog]          │  ← Primary button
│                                     │
└─────────────────────────────────────┘
```

- Centered in container
- Simple line icon (not illustration)
- Title + description + single CTA

### 4.12 Skeleton Loaders

- Animated shimmer on `--color-bg-tertiary`
- Match shape of content (text lines, cards, table rows)
- Use during data fetch, not for entire page (prefer partial loading)

---

## 5. Screen Specifications

### 5.1 Dashboard

**Route:** `/`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Dashboard                                    [Date Filter ▼]│
├─────────────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐        │
│ │ Open     │ │ Won      │ │ Win Rate │ │ Backlog  │        │
│ │ Deals    │ │ This Mo  │ │ 90 days  │ │          │        │
│ │ 47 $1.2M │ │ 8 $340K  │ │ 62%      │ │ 5        │        │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘        │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐ ┌─────────────────────────┐    │
│ │ Pipeline Funnel         │ │ Won vs Lost Trend       │    │
│ │ [Chart]                 │ │ [Chart]                 │    │
│ └─────────────────────────┘ └─────────────────────────┘    │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐ ┌─────────────────────────┐    │
│ │ Upcoming Deliveries     │ │ Backlog Highlights      │    │
│ │ [Table - 5 rows]        │ │ [List - 5 items]        │    │
│ │ View all →              │ │ View all →              │    │
│ └─────────────────────────┘ └─────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 Deals List

**Route:** `/deals`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Deals                                      [+ New Deal]     │
├─────────────────────────────────────────────────────────────┤
│ [Search...] [Progress ▼] [Status ▼] [Tags ▼]  [Table|Kanban]│
├─────────────────────────────────────────────────────────────┤
│ ☐ │ Company      │ PIC    │ Brand │ Progress │ Total │ ⋮  │
│───│──────────────│────────│───────│──────────│───────│────│
│ ☐ │ Acme Corp    │ John   │ Nike  │ Quoting  │ $45K  │ ⋮  │
│ ☐ │ Beta Inc     │ Jane   │ Adidas│ Negotiat │ $120K │ ⋮  │
│ ...                                                         │
├─────────────────────────────────────────────────────────────┤
│ Showing 1-25 of 47                    [< 1 2 3 >] [25 ▼]   │
└─────────────────────────────────────────────────────────────┘
```

**Kanban variant:** Horizontal columns per progress stage, cards draggable.

### 5.3 Deal Detail Panel

**Trigger:** Row click or card click

**Layout (slide-over, 480px):**
```
┌─────────────────────────────────────┐
│ Acme Corp                    [×]   │
│ ● Quoting  │ Open  │ $45,000      │
├─────────────────────────────────────┤
│ CONTACT                             │
│ PIC: John Smith                     │
│ Tel: +1 555-1234                    │
│ Email: john@acme.com                │
│ Location: New York                  │
├─────────────────────────────────────┤
│ INQUIRY                             │
│ RFQ for 500 units athletic wear...  │
│ Brand: Nike                         │
├─────────────────────────────────────┤
│ LINE ITEMS                [+ Add]   │
│ ┌─────────────────────────────────┐ │
│ │ Brand │ Item │ Qty │ Price │ Tot│ │
│ │ Nike  │ Shirt│ 500 │ $50   │$25K│ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ SUPPLIER PIPELINE         [+ Add]   │
│ ┌─────────────────────────────────┐ │
│ │ Supplier A │ Fabric │ ● Waiting│ │
│ └─────────────────────────────────┘ │
├─────────────────────────────────────┤
│ ACTIVITY                            │
│ • Progress → Quoting (2 days ago)   │
│ • Created (5 days ago)              │
├─────────────────────────────────────┤
│ [Move to Backlog] [Mark Won] [Edit] │
└─────────────────────────────────────┘
```

### 5.4 Suppliers (Global Pipeline)

**Route:** `/suppliers`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Supplier Pipeline                                           │
├─────────────────────────────────────────────────────────────┤
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐                │
│ │Waiting │ │PO      │ │On      │ │Delivered│               │
│ │Quote: 8│ │Issued:5│ │Deliv:3 │ │Done: 12 │               │
│ └────────┘ └────────┘ └────────┘ └────────┘                │
├─────────────────────────────────────────────────────────────┤
│ [Search...] [Status ▼] [Supplier ▼]                         │
├─────────────────────────────────────────────────────────────┤
│ Supplier    │ Item      │ Status  │ Deal     │ Expected │ ⋮ │
│─────────────│───────────│─────────│──────────│──────────│───│
│ Supplier A  │ Fabric    │ Waiting │ Acme     │ —        │ ⋮ │
│ Supplier B  │ Buttons   │ PO Issd │ Beta Inc │ Mar 15   │ ⋮ │
└─────────────────────────────────────────────────────────────┘
```

### 5.5 Backlog

**Route:** `/backlog`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Backlog                                                     │
├─────────────────────────────────────────────────────────────┤
│ [Reason ▼] [Priority ▼]                                     │
├─────────────────────────────────────────────────────────────┤
│ Deal        │ Reason          │ Priority │ Follow-up │ Days │
│─────────────│─────────────────│──────────│───────────│──────│
│ Acme Corp   │ Waiting Quote   │ ● High   │ Mar 10    │ 5    │
│ Gamma LLC   │ Customer Hold   │ ● Medium │ —         │ 12   │
├─────────────────────────────────────────────────────────────┤
│ Actions: [Promote to Active] [Edit] [Remove]                │
└─────────────────────────────────────────────────────────────┘
```

### 5.6 Deliveries

**Route:** `/deliveries`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Upcoming Deliveries                        [14 days ▼]      │
├─────────────────────────────────────────────────────────────┤
│ ⚠️ 2 overdue  │  3 due this week  │  4 due next week       │
├─────────────────────────────────────────────────────────────┤
│ │ Company    │ Brand │ Delivery End │ Days │ Progress │ ⋮ │
│─│────────────│───────│──────────────│──────│──────────│───│
│🔴│ Delta Co   │ Puma  │ Mar 1        │ -9   │ In Deliv │ ⋮ │
│🟠│ Echo Ltd   │ Nike  │ Mar 8        │ 2    │ Won      │ ⋮ │
│🔵│ Foxtrot    │ Adidas│ Mar 15       │ 9    │ In Deliv │ ⋮ │
└─────────────────────────────────────────────────────────────┘
```

### 5.7 Analytics

**Route:** `/analytics`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Analytics                    [Last 90 days ▼] [Export ▼]   │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐ ┌─────────────────────────┐    │
│ │ Pipeline by Stage       │ │ Win/Loss Breakdown      │    │
│ │ [Funnel Chart]          │ │ [Donut Chart]           │    │
│ └─────────────────────────┘ └─────────────────────────┘    │
├─────────────────────────────────────────────────────────────┤
│ ┌─────────────────────────┐ ┌─────────────────────────┐    │
│ │ Revenue by Brand        │ │ Pipeline Velocity       │    │
│ │ [Horizontal Bar]        │ │ [Bar: days per stage]   │    │
│ └─────────────────────────┘ └─────────────────────────┘    │
├─────────────────────────────────────────────────────────────┤
│ Supplier Performance Scorecard                              │
│ [Table: supplier, on-time %, avg quote days, total POs]    │
└─────────────────────────────────────────────────────────────┘
```

### 5.8 Settings

**Route:** `/settings`

**Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ Settings                                                    │
├──────────────┬──────────────────────────────────────────────┤
│ General      │ Timezone: [Asia/Singapore ▼]                │
│ Excel Sync   │ Currency: [SGD ▼]                           │
│ Notifications│ Date format: [DD/MM/YYYY ▼]                 │
│ Pipeline     │                                              │
│ Appearance   │                                              │
│ Data         │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

Sub-sections render in right panel when selected from left menu.

---

## 6. Responsive Behavior

### 6.1 Breakpoints

| Name | Width | Behavior |
|------|-------|----------|
| `sm` | < 640px | Sidebar hidden (hamburger drawer), single column, horizontal table scroll |
| `md` | 640–1024px | Sidebar fixed visible, 2-column grids |
| `lg` | 1024–1440px | Sidebar expanded, 3-column grids |
| `xl` | > 1440px | Full layout, 4-column KPI grids |

### 6.2 Mobile Adaptations (Implemented)

- Sidebar becomes hamburger drawer with backdrop overlay (`md:hidden` toggle)
- Tables use horizontal scroll (`overflow-x-auto`) on narrow screens
- KPI cards and filter bars stack vertically
- Dev server binds `0.0.0.0` — access from phone via laptop LAN IP (e.g. `http://192.168.1.10:3000`)

### 6.3 Mobile Adaptations (Planned)

- Tables become card lists (stacked fields)
- Slide-over panels become full-screen modals on smallest breakpoints

---

## 7. Accessibility

- **WCAG 2.1 AA** compliance target
- Color contrast: 4.5:1 for text, 3:1 for large text and UI components
- Focus indicators: visible focus ring on all interactive elements
- Keyboard navigation: full app usable without mouse
- Screen reader: ARIA labels on icons, status announcements on actions
- Reduced motion: respect `prefers-reduced-motion`

---

## 8. Implementation Notes

### 8.1 Recommended Stack

- **CSS:** Tailwind CSS with custom design tokens in `tailwind.config.js`
- **Components:** shadcn/ui (Radix primitives + Tailwind)
- **Tables:** TanStack Table
- **Charts:** Recharts
- **Icons:** Lucide React (consistent stroke width)

### 8.2 Token Implementation

Define tokens as CSS variables in `:root` and `[data-theme="dark"]`, reference in Tailwind config:

```js
// tailwind.config.js (example)
theme: {
  extend: {
    colors: {
      bg: {
        primary: 'var(--color-bg-primary)',
        secondary: 'var(--color-bg-secondary)',
      },
      accent: 'var(--color-accent)',
      // ...
    },
  },
},
```

### 8.3 Component Library Structure

```
components/
├── ui/           # shadcn primitives (button, input, card, etc.)
├── layout/       # AppShell, Sidebar, TopBar
├── deals/        # DealTable, DealKanban, DealDetailPanel
├── suppliers/    # SupplierPipelineTable
├── backlog/      # BacklogTable
├── deliveries/   # DeliveriesTable
├── analytics/    # Charts, KPICard
└── shared/       # StatusPill, EmptyState, DataTable
```

---

## 9. Reference

**Mood board:**
- SAP Fiori Horizon theme (list reports, object pages)
- Apple macOS System Settings
- Linear app (clean tables, subtle animations)
- Notion databases (inline editing, filters)

**Avoid:**
- Salesforce Lightning (too busy)
- Generic Bootstrap admin templates
- Colorful startup dashboards
